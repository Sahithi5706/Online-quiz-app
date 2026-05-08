import express from 'express'
import { Webhook } from 'svix'
import { getPool } from '../config/db.js'

const router = express.Router()

router.post(
  '/clerk',
  express.raw({ type: 'application/json' }),
  async (req, res) => {
    const secret = process.env.CLERK_WEBHOOK_SECRET

    if (!secret) {
      return res.status(500).json({ error: 'CLERK_WEBHOOK_SECRET not set' })
    }

    const wh = new Webhook(secret)
    let evt

    try {
      evt = wh.verify(req.body, {
        'svix-id':        req.headers['svix-id'],
        'svix-timestamp': req.headers['svix-timestamp'],
        'svix-signature': req.headers['svix-signature'],
      })
    } catch (err) {
      console.error('Webhook verification failed:', err.message)
      return res.status(400).json({ error: 'Invalid webhook signature' })
    }

    const pool = getPool()
    const { type, data } = evt

    try {
      if (type === 'user.created' || type === 'user.updated') {
        const clerk_id   = data.id
        const name       = `${data.first_name ?? ''} ${data.last_name ?? ''}`.trim() || data.username || 'Anonymous'
        const email      = data.email_addresses?.[0]?.email_address ?? ''
        const phone      = data.phone_numbers?.[0]?.phone_number ?? null
        const avatar_url = data.image_url ?? ''

        await pool.query(`
          INSERT INTO users (clerk_id, name, email, phone, avatar_url)
          VALUES (?, ?, ?, ?, ?)
          ON DUPLICATE KEY UPDATE
            name       = VALUES(name),
            email      = VALUES(email),
            phone      = VALUES(phone),
            avatar_url = VALUES(avatar_url),
            last_login = CURRENT_TIMESTAMP
        `, [clerk_id, name, email, phone, avatar_url])

        console.log(`✅ User ${type}: ${email}`)
      }

      if (type === 'user.deleted') {
        await pool.query(
          'DELETE FROM users WHERE clerk_id = ?', [data.id]
        )
        console.log(`🗑️ User deleted: ${data.id}`)
      }

      res.json({ received: true })
    } catch (err) {
      console.error('Webhook DB error:', err.message)
      res.status(500).json({ error: err.message })
    }
  }
)

export default router