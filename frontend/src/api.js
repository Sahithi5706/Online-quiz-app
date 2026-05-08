// src/api.js
const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8080';

/* ── Categories ─────────────────────────────────────────────────────── */
export async function getCategories() {
  const res = await fetch(`${API_BASE}/api/categories`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();   // { success: true, data: [...] }
}

/* ── Questions ──────────────────────────────────────────────────────── */
export async function getQuestions(categoryId, difficulty = 'all') {
  const query = new URLSearchParams({ difficulty });
  const res   = await fetch(`${API_BASE}/api/questions/${categoryId}?${query}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();   // { success: true, data: { questions: [...] } }
}

/* ── Check answer ───────────────────────────────────────────────────── */
export async function checkAnswer(questionId, answer) {
  const res = await fetch(`${API_BASE}/api/answer/${questionId}`, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify({ answer }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();   // { success: true, data: { correct, correct_answer, correct_text } }
}

/* ── Save score ─────────────────────────────────────────────────────── */
export async function saveScore(payload) {
  const res = await fetch(`${API_BASE}/api/score`, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

/* ── Leaderboard ────────────────────────────────────────────────────── */
export async function getScores(category = 'all') {
  const query = new URLSearchParams({ category });
  const res   = await fetch(`${API_BASE}/api/scores?${query}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();   // { success: true, data: [...] }
}

/* ── Sync Clerk user to DB ──────────────────────────────────────────── */
export async function syncUser(payload) {
  const res = await fetch(`${API_BASE}/api/users/sync`, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}