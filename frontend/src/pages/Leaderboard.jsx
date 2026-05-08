// src/pages/Leaderboard.jsx
import { useEffect, useState } from 'react';
import { getCategories, getScores } from '../api.js';
import DifficultyPill from '../components/DifficultyPill.jsx';
import Loader from '../components/Loader.jsx';

const MEDALS = ['🥇', '🥈', '🥉'];

const TABLE_HEADERS = ['#', 'Player', 'Category', 'Score', 'Difficulty', 'Time', 'Date'];

// Map category names → emoji (DB has no icon column)
const CATEGORY_ICONS = {
  HTML:      '🌐',
  Bootstrap: '🅱️',
  React:     '⚛️',
};

export default function Leaderboard() {
  const [categories, setCategories] = useState([]);
  const [scores,     setScores]     = useState([]);
  const [filter,     setFilter]     = useState('all');
  const [loading,    setLoading]    = useState(true);
  const [error,      setError]      = useState(null);

  // Load categories for filter tabs
  useEffect(() => {
    getCategories()
      .then(r => setCategories(r.data || []))
      .catch(console.error);
  }, []);

  // Load scores whenever filter changes
  useEffect(() => {
    setLoading(true);
    setError(null);
    getScores(filter)
      .then(r => setScores(r.data || []))
      .catch(err => { console.error(err); setError(err.message); })
      .finally(() => setLoading(false));
  }, [filter]);

  const formatDate = dateStr =>
    new Date(dateStr).toLocaleDateString('en-GB', {
      day: '2-digit', month: 'short', year: 'numeric',
    });

  const filterTabs = [
    { id: 'all', name: 'All Categories' },
    ...categories.map(c => ({ id: String(c.id), name: c.name })),
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 pb-16">

      {/* ── Header ────────────────────────────────────────── */}
      <div className="text-center py-12 fade-up">
        <h1 className="text-4xl font-extrabold tracking-tight mb-2">🏆 Leaderboard</h1>
        <p className="text-slate-400">Top players across all categories</p>
      </div>

      {/* ── Filter tabs ───────────────────────────────────── */}
      <div className="flex flex-wrap gap-2 justify-center mb-8">
        {filterTabs.map(({ id, name }) => (
          <button
            key={id}
            onClick={() => setFilter(id)}
            className={`px-4 py-1.5 rounded-full text-sm font-semibold border transition-all
              ${filter === id
                ? 'bg-violet-500/15 border-violet-500 text-violet-300'
                : 'border-[#2a2a42] text-slate-400 hover:border-violet-500/50 hover:text-violet-300'}`}
          >
            {CATEGORY_ICONS[name] || ''} {name}
          </button>
        ))}
      </div>

      {/* ── Table ─────────────────────────────────────────── */}
      <div className="bg-[#13131f] border border-[#2a2a42] rounded-3xl overflow-hidden">
        {loading ? (
          <Loader text="Loading scores…" />
        ) : error ? (
          <div className="text-center py-16 text-slate-500">
            <p className="text-4xl mb-3">⚠️</p>
            <p className="text-red-400">{error}</p>
            <p className="text-sm mt-1">Check your backend is running on port 8080.</p>
          </div>
        ) : scores.length === 0 ? (
          <div className="text-center py-16 text-slate-500">
            <p className="text-4xl mb-3">🎯</p>
            <p>No scores yet — be the first to play!</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-[#1c1c2e] border-b border-[#2a2a42]">
                  {TABLE_HEADERS.map(h => (
                    <th key={h}
                        className="px-4 py-3 text-left text-[11px] font-bold
                                   uppercase tracking-widest text-slate-500">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {scores.map((s, i) => (
                  <tr key={s.id}
                      className="border-b border-[#2a2a42] last:border-none
                                 hover:bg-[#1c1c2e] transition-colors">

                    {/* Rank */}
                    <td className="px-4 py-3">
                      {i < 3
                        ? <span className="text-xl">{MEDALS[i]}</span>
                        : <span className="inline-flex w-7 h-7 items-center justify-center
                                           rounded-lg bg-[#1c1c2e] text-xs font-bold
                                           text-slate-500 border border-[#2a2a42]">
                            {i + 1}
                          </span>}
                    </td>

                    {/* Player */}
                    <td className="px-4 py-3 font-bold text-sm text-white">{s.player_name}</td>

                    {/* Category – uses category_name + color from JOIN */}
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold
                                       bg-[#1c1c2e] border border-[#2a2a42] rounded-full
                                       px-2.5 py-1">
                        {CATEGORY_ICONS[s.category_name] || '📚'} {s.category_name}
                      </span>
                    </td>

                    {/* Score */}
                    <td className="px-4 py-3">
                      <span className="font-bold text-sm text-white">
                        {s.score}/{s.total}
                      </span>
                      <span className="ml-2 px-2 py-0.5 rounded-full text-xs font-bold
                                       bg-violet-500/15 text-violet-400">
                        {s.percentage}%
                      </span>
                    </td>

                    {/* Difficulty */}
                    <td className="px-4 py-3">
                      <DifficultyPill level={(s.difficulty || 'all').toLowerCase()} />
                    </td>

                    {/* Time */}
                    <td className="px-4 py-3 text-slate-400 text-sm">{s.time_taken}s</td>

                    {/* Date */}
                    <td className="px-4 py-3 text-slate-500 text-xs">
                      {formatDate(s.played_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
