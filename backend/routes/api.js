// routes/api.js
import express from 'express';
import pool from '../config/db.js';
 
const router = express.Router();
 
/* ── GET ALL CATEGORIES ──────────────────────────────────────────────── */
// DB columns: id, name, color, description
router.get('/categories', async (req, res) => {
  try {
    const [categories] = await pool.query('SELECT * FROM categories ORDER BY id');
    res.json({ success: true, data: categories });
  } catch (err) {
    console.error('GET /categories:', err.message);
    res.status(500).json({ success: false, message: 'Failed to fetch categories' });
  }
});
 
/* ── GET QUESTIONS (30, randomised each time) ────────────────────────── */
// DB columns: id, question, option_a–d, correct_answer, category_id, difficulty
router.get('/questions/:categoryId', async (req, res) => {
  const { categoryId } = req.params;
  const { difficulty }  = req.query;   // 'easy' | 'medium' | 'hard' | 'all' | undefined
 
  try {
    let sql    = 'SELECT * FROM questions WHERE category_id = ?';
    const params = [categoryId];
 
    if (difficulty && difficulty !== 'all') {
      sql += ' AND LOWER(difficulty) = ?';
      params.push(difficulty.toLowerCase());
    }
 
    sql += ' ORDER BY RAND() LIMIT 30';
 
    const [questions] = await pool.query(sql, params);
 
    const formatted = questions.map(q => ({
      id:          q.id,
      category_id: q.category_id,
      question:    q.question,
      options: {
        A: q.option_a,
        B: q.option_b,
        C: q.option_c,
        D: q.option_d,
      },
      difficulty: q.difficulty ? q.difficulty.toLowerCase() : 'medium',
    }));
 
    res.json({ success: true, data: { questions: formatted } });
  } catch (err) {
    console.error('GET /questions/:categoryId:', err.message);
    res.status(500).json({ success: false, message: 'Failed to fetch questions' });
  }
});
 
/* ── CHECK ANSWER ────────────────────────────────────────────────────── */
router.post('/answer/:questionId', async (req, res) => {
  const { questionId } = req.params;
  const { answer }     = req.body;      // 'A' | 'B' | 'C' | 'D' | ''
 
  try {
    const [rows] = await pool.query(
      'SELECT correct_answer, option_a, option_b, option_c, option_d FROM questions WHERE id = ?',
      [questionId]
    );
 
    if (!rows.length) {
      return res.status(404).json({ success: false, message: 'Question not found' });
    }
 
    const row           = rows[0];
    const correctLetter = row.correct_answer.toUpperCase();
    const answerUpper   = (answer || '').toUpperCase();
    const isCorrect     = answerUpper === correctLetter;
 
    const optionMap = {
      A: row.option_a,
      B: row.option_b,
      C: row.option_c,
      D: row.option_d,
    };
 
    res.json({
      success: true,
      data: {
        correct:        isCorrect,
        correct_answer: correctLetter,
        correct_text:   optionMap[correctLetter] || '',
      },
    });
  } catch (err) {
    console.error('POST /answer/:questionId:', err.message);
    res.status(500).json({ success: false, message: 'Failed to check answer' });
  }
});
 
/* ── SAVE SCORE ──────────────────────────────────────────────────────── */
// DB columns: player_name, category_id, score, total, difficulty, time_taken
// percentage is STORED GENERATED, played_at has DEFAULT CURRENT_TIMESTAMP
router.post('/score', async (req, res) => {
  const {
    player_name,
    category_id,
    score,
    total,
    difficulty  = 'all',
    time_taken  = 0,
  } = req.body;
 
  if (!player_name || !category_id || score === undefined || !total) {
    return res.status(400).json({ success: false, message: 'Missing required fields' });
  }
 
  try {
    await pool.query(
      `INSERT INTO scores (player_name, category_id, score, total, difficulty, time_taken)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [player_name, parseInt(category_id), score, total, difficulty, time_taken]
    );
    res.json({ success: true, message: 'Score saved' });
  } catch (err) {
    console.error('POST /score:', err.message);
    res.status(500).json({ success: false, message: 'Failed to save score' });
  }
});
 
/* ── GET LEADERBOARD ─────────────────────────────────────────────────── */
router.get('/scores', async (req, res) => {
  const { category } = req.query;   // 'all' or numeric id string
 
  try {
    let sql = `
      SELECT
        s.id,
        s.player_name,
        s.score,
        s.total,
        s.percentage,
        s.difficulty,
        s.time_taken,
        s.played_at,
        c.name  AS category_name,
        c.color AS color
      FROM scores s
      JOIN categories c ON c.id = s.category_id
    `;
    const params = [];
 
    if (category && category !== 'all') {
      sql += ' WHERE s.category_id = ?';
      params.push(category);
    }
 
    sql += ' ORDER BY s.percentage DESC, s.score DESC, s.time_taken ASC LIMIT 100';
 
    const [scores] = await pool.query(sql, params);
    res.json({ success: true, data: scores });
  } catch (err) {
    console.error('GET /scores:', err.message);
    res.status(500).json({ success: false, message: 'Failed to fetch scores' });
  }
});
 
/* ── SYNC USER from Clerk ─────────────────────────────────────────────── */
// DB columns: username, email, password (password stored as clerk_id as placeholder)
router.post('/users/sync', async (req, res) => {
  const { clerk_id, email, full_name, username } = req.body;
 
  if (!clerk_id) {
    return res.status(400).json({ success: false, message: 'clerk_id is required' });
  }
 
  try {
    // Use clerk_id as password placeholder since the users table has a password column
    // and username maps to full_name or username from Clerk
    const displayName = username || full_name || email?.split('@')[0] || 'User';
 
    await pool.query(
      `INSERT INTO users (username, email, password)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE
         username = VALUES(username),
         email    = VALUES(email)`,
      [displayName, email || null, clerk_id]
    );
    res.json({ success: true, message: 'User synced' });
  } catch (err) {
    console.error('POST /users/sync:', err.message);
    res.status(500).json({ success: false, message: 'Failed to sync user' });
  }
});
 
export default router;
 