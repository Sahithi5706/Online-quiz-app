// src/pages/Home.jsx
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getCategories } from '../api.js';
import Loader from '../components/Loader.jsx';

const HOW_IT_WORKS = [
  { step: '01', icon: '🎯', title: 'Pick a Category',    desc: 'Choose from HTML, Bootstrap, or React.' },
  { step: '02', icon: '⚡', title: 'Answer Fast',        desc: 'Each question has a 20-second timer. Think quick!' },
  { step: '03', icon: '🏆', title: 'Claim the Top Spot', desc: 'Submit your score and climb the global leaderboard.' },
];

// Map category names to emoji icons (DB has no icon column)
const CATEGORY_ICONS = {
  HTML:      '🌐',
  Bootstrap: '🅱️',
  React:     '⚛️',
};

export default function Home() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading]       = useState(true);
  const [error, setError]           = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    getCategories()
      .then(r => setCategories(r.data || []))
      .catch(err => { console.error(err); setError(err.message); })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loader text="Loading categories…" />;

  if (error) return (
    <div className="text-center mt-10">
      <p className="text-red-400 mb-2">❌ API Error: {error}</p>
      <p className="text-gray-500 text-sm">Make sure your backend is running on http://localhost:8080</p>
    </div>
  );

  if (!categories.length) return (
    <p className="text-center mt-10 text-gray-400">No categories found</p>
  );

  const stats = [
    { num: categories.length, label: 'Categories' },
    { num: '90+',             label: 'Questions' },
    { num: '3',               label: 'Difficulty Levels' },
    { num: '⏱',              label: 'Timed Rounds' },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 pb-16">

      {/* ── Hero ────────────────────────────────────────────── */}
      <section className="relative text-center py-20 overflow-hidden">
        {/* floating background blobs */}
        <div className="absolute inset-0 -z-10 pointer-events-none">
          <div className="float-shape absolute top-10 left-1/4 w-72 h-72 rounded-full
                          bg-violet-600/10 blur-3xl" />
          <div className="float-shape absolute bottom-0 right-1/4 w-64 h-64 rounded-full
                          bg-indigo-500/10 blur-3xl" style={{ animationDelay: '3s' }} />
        </div>

        <div className="fade-up">
          <span className="inline-block px-3 py-1 mb-4 rounded-full text-xs font-bold
                           bg-violet-500/15 text-violet-400 border border-violet-500/30 tracking-widest uppercase">
            Test Your Knowledge
          </span>
          <h1 className="text-5xl sm:text-6xl font-extrabold tracking-tight mb-4 leading-tight">
            Ultimate&nbsp;<span className="text-violet-400">Quiz</span>&nbsp;App&nbsp;🚀
          </h1>
          <p className="text-slate-400 text-lg mb-8 max-w-xl mx-auto">
            Pick a category, race the clock, and climb the leaderboard.
          </p>
          <button
            onClick={() => document.getElementById('cats')?.scrollIntoView({ behavior: 'smooth' })}
            className="px-8 py-3 rounded-xl font-bold bg-violet-600 hover:bg-violet-500
                       text-white transition-all hover:-translate-y-0.5
                       hover:shadow-xl hover:shadow-violet-900/40"
          >
            Play Now →
          </button>
        </div>
      </section>

      {/* ── Stats ───────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-14">
        {stats.map(({ num, label }) => (
          <div key={label}
               className="p-5 bg-[#13131f] border border-[#2a2a42] rounded-2xl text-center
                          hover:border-violet-500/40 transition-colors">
            <div className="text-2xl font-extrabold text-white mb-1">{num}</div>
            <div className="text-xs text-slate-500 font-medium uppercase tracking-wider">{label}</div>
          </div>
        ))}
      </div>

      {/* ── Categories ──────────────────────────────────────── */}
      <div id="cats" className="mb-14">
        <h2 className="text-2xl font-extrabold mb-6 tracking-tight">
          Choose a Category
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          {categories.map(cat => (
            <div
              key={cat.id}
              onClick={() => navigate(`/quiz/${cat.id}`)}
              className="cat-card relative p-6 bg-[#13131f] border border-[#2a2a42]
                         rounded-2xl cursor-pointer overflow-hidden
                         hover:border-violet-500/50 transition-all hover:-translate-y-1
                         hover:shadow-xl hover:shadow-violet-900/20"
            >
              {/* colour accent bar */}
              <div
                className="cat-bar absolute bottom-0 left-0 h-0.5 w-full"
                style={{ backgroundColor: cat.color || '#7c3aed' }}
              />

              <div className="flex items-start justify-between mb-4">
                <span className="text-3xl">
                  {CATEGORY_ICONS[cat.name] ?? '📚'}
                </span>
                <span className="cat-arrow text-violet-400 text-lg">→</span>
              </div>

              <h3 className="font-bold text-lg text-white mb-1">{cat.name}</h3>
              <p className="text-sm text-slate-500 leading-snug">
                {cat.description || 'Test your knowledge!'}
              </p>
              <div className="mt-3 text-xs font-semibold text-slate-600">30 questions</div>
            </div>
          ))}
        </div>
      </div>

      {/* ── How it works ────────────────────────────────────── */}
      <div className="text-center">
        <h2 className="text-2xl font-extrabold mb-8 tracking-tight">How It Works</h2>
        <div className="grid sm:grid-cols-3 gap-6">
          {HOW_IT_WORKS.map(({ step, icon, title, desc }) => (
            <div key={step}
                 className="p-6 bg-[#13131f] border border-[#2a2a42] rounded-2xl
                            hover:border-violet-500/30 transition-colors text-left">
              <div className="text-xs font-bold text-violet-500 mb-3 tracking-widest">{step}</div>
              <div className="text-3xl mb-3">{icon}</div>
              <div className="font-bold text-white mb-1">{title}</div>
              <div className="text-sm text-slate-500">{desc}</div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}
