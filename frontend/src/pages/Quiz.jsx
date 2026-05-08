// src/pages/Quiz.jsx
import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useUser } from '@clerk/clerk-react';
import { checkAnswer, getCategories, getQuestions, saveScore } from '../api.js';
import DifficultyPill from '../components/DifficultyPill.jsx';
import Loader from '../components/Loader.jsx';

const TIMER_MAX = 20;
const LETTERS   = ['A', 'B', 'C', 'D'];

const getResultMeta = pct => ({
  emoji: pct === 100 ? '🏆' : pct >= 80 ? '🎉' : pct >= 60 ? '😊' : pct >= 40 ? '😅' : '😬',
  title:
    pct === 100 ? 'Perfect Score!'    :
    pct >= 80   ? 'Excellent!'        :
    pct >= 60   ? 'Good Job!'         :
    pct >= 40   ? 'Not Bad!'          : 'Keep Practising!',
  sub:
    pct === 100 ? "Absolutely flawless — you're a legend!" :
    pct >= 80   ? 'Outstanding performance!'               :
    pct >= 60   ? 'Solid effort, keep going!'              :
                  'Study up and try again!',
});

export default function Quiz() {
  const { categoryId } = useParams();
  const navigate       = useNavigate();
  const { user }       = useUser();

  const [screen,       setScreen]       = useState('setup');
  const [category,     setCategory]     = useState(null);
  const [playerName,   setPlayerName]   = useState('');
  const [difficulty,   setDifficulty]   = useState('all');
  const [nameError,    setNameError]    = useState(false);
  const [questions,    setQuestions]    = useState([]);
  const [current,      setCurrent]      = useState(0);
  const [score,        setScore]        = useState(0);
  const [wrongCount,   setWrongCount]   = useState(0);
  const [totalTime,    setTotalTime]    = useState(0);
  const [answered,     setAnswered]     = useState(false);
  const [chosen,       setChosen]       = useState(null);
  const [correctAnswer,setCorrectAnswer]= useState(null);
  const [correctText,  setCorrectText]  = useState('');
  const [feedback,     setFeedback]     = useState(null);
  const [timeLeft,     setTimeLeft]     = useState(TIMER_MAX);

  const timerRef = useRef(null);
  const qTimeRef = useRef(0);
  // keep a stable ref to score so nextQuestion callback always has latest value
  const scoreRef = useRef(0);

  // Pre-fill name from Clerk
  useEffect(() => {
    if (user?.fullName)  setPlayerName(user.fullName);
    else if (user?.username) setPlayerName(user.username);
  }, [user]);

  // Load category name for the header
  useEffect(() => {
    getCategories()
      .then(r => {
        // r.data is the array directly (our API returns { success, data: [...] })
        const list  = r.data || [];
        const found = list.find(c => c.id === parseInt(categoryId));
        if (found) setCategory(found);
      })
      .catch(console.error);
  }, [categoryId]);

  const resetQ = useCallback(() => {
    setAnswered(false);
    setChosen(null);
    setCorrectAnswer(null);
    setCorrectText('');
    setFeedback(null);
    setTimeLeft(TIMER_MAX);
    qTimeRef.current = 0;
    clearInterval(timerRef.current);
  }, []);

  // Keep scoreRef in sync
  useEffect(() => { scoreRef.current = score; }, [score]);

  // Timer – only runs during quiz screen while not answered
  useEffect(() => {
    if (screen !== 'quiz' || answered) return;

    timerRef.current = setInterval(() => {
      setTimeLeft(t => {
        if (t <= 1) {
          clearInterval(timerRef.current);
          handleTimeout();
          return 0;
        }
        return t - 1;
      });
      qTimeRef.current += 1;
    }, 1000);

    return () => clearInterval(timerRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen, current, answered]);

  /* ── Start quiz ─────────────────────────────────────── */
  const startQuiz = async () => {
    if (!playerName.trim()) { setNameError(true); return; }
    setScreen('loading');
    try {
      const res = await getQuestions(categoryId, difficulty);
      // res.data.questions
      const qs  = res.data?.questions || [];
      if (!qs.length) {
        alert('No questions found for this filter. Try a different difficulty.');
        setScreen('setup');
        return;
      }
      setQuestions(qs);
      setScore(0);
      scoreRef.current = 0;
      setWrongCount(0);
      setTotalTime(0);
      setCurrent(0);
      resetQ();
      setScreen('quiz');
    } catch (err) {
      console.error(err);
      setScreen('setup');
    }
  };

  /* ── Submit answer ──────────────────────────────────── */
  const submitAnswer = async letter => {
    if (answered) return;
    setAnswered(true);
    setChosen(letter);
    clearInterval(timerRef.current);
    setTotalTime(t => t + qTimeRef.current);

    try {
      const res = await checkAnswer(questions[current].id, letter);
      const d   = res.data;
      setCorrectAnswer(d.correct_answer);
      setCorrectText(d.correct_text);
      setFeedback(d.correct ? 'correct' : 'wrong');
      if (d.correct) {
        setScore(s => { scoreRef.current = s + 1; return s + 1; });
      } else {
        setWrongCount(w => w + 1);
      }
    } catch (err) {
      console.error(err);
      setFeedback('wrong');
      setWrongCount(w => w + 1);
    }
  };

  /* ── Handle timeout ─────────────────────────────────── */
  const handleTimeout = async () => {
    if (answered) return;
    setAnswered(true);
    setTotalTime(t => t + TIMER_MAX);
    setWrongCount(w => w + 1);

    try {
      const res = await checkAnswer(questions[current].id, '');
      const d   = res.data;
      setCorrectAnswer(d.correct_answer);
      setCorrectText(d.correct_text);
      setFeedback('timeout');
    } catch (err) {
      console.error(err);
      setFeedback('timeout');
    }
  };

  /* ── Next question / finish ─────────────────────────── */
  const nextQuestion = async () => {
    clearInterval(timerRef.current);
    const isLast = current + 1 >= questions.length;

    if (isLast) {
      // Save score – use scoreRef for the definitive value
      try {
        await saveScore({
          player_name: playerName,
          category_id: parseInt(categoryId),
          score:       scoreRef.current,
          total:       questions.length,
          difficulty,
          time_taken:  totalTime,
        });
      } catch (err) {
        console.error('saveScore failed:', err.message);
      }
      setScreen('result');
    } else {
      setCurrent(c => c + 1);
      resetQ();
    }
  };

  /* ── Render guards ──────────────────────────────────── */
  if (!category) return <Loader />;
  if (screen === 'loading') return <Loader text="Loading questions…" />;

  const pct = questions.length ? Math.round((score / questions.length) * 100) : 0;
  const { emoji, title, sub } = getResultMeta(pct);

  /* ── SETUP SCREEN ───────────────────────────────────── */
  if (screen === 'setup') {
    return (
      <div className="min-h-[calc(100vh-65px)] flex items-center justify-center p-4">
        <div className="fade-up w-full max-w-md bg-[#13131f] border border-[#2a2a42]
                        rounded-3xl p-8 shadow-[0_32px_80px_rgba(0,0,0,.5)]">
          <h2 className="text-2xl font-extrabold mb-1">{category.name} Quiz</h2>
          <p className="text-slate-500 text-sm mb-6">Set up your game</p>

          {/* Name input */}
          <label className="block text-xs font-bold uppercase tracking-wider
                            text-slate-500 mb-1.5">Your Name</label>
          <input
            placeholder="Enter your name"
            value={playerName}
            onChange={e => { setPlayerName(e.target.value); setNameError(false); }}
            className={`w-full px-4 py-2.5 rounded-xl bg-[#1c1c2e] border text-white
                        placeholder-slate-600 outline-none transition-colors
                        focus:border-violet-500
                        ${nameError ? 'border-red-500' : 'border-[#2a2a42]'}`}
          />
          {nameError && <p className="text-red-400 text-xs mt-1">Please enter your name</p>}

          {/* Difficulty */}
          <label className="block text-xs font-bold uppercase tracking-wider
                            text-slate-500 mt-5 mb-2">Difficulty</label>
          <div className="flex gap-2">
            {['all', 'easy', 'medium', 'hard'].map(d => (
              <button
                key={d}
                onClick={() => setDifficulty(d)}
                className={`flex-1 py-1.5 rounded-lg text-sm font-semibold capitalize transition-all
                  ${difficulty === d
                    ? 'bg-violet-600 text-white shadow-lg shadow-violet-900/30'
                    : 'bg-[#1c1c2e] text-slate-400 hover:text-white border border-[#2a2a42]'}`}
              >
                {d}
              </button>
            ))}
          </div>

          <button
            onClick={startQuiz}
            className="mt-6 w-full py-3 rounded-xl font-bold bg-violet-700
                       hover:bg-violet-600 text-white transition-all
                       hover:-translate-y-0.5 hover:shadow-lg hover:shadow-violet-900/40"
          >
            Start Quiz →
          </button>
          <button
            onClick={() => navigate('/')}
            className="mt-2 w-full py-2.5 rounded-xl text-sm font-medium
                       bg-[#1c1c2e] text-slate-400 hover:text-white
                       border border-[#2a2a42] transition-colors"
          >
            ← Back Home
          </button>
        </div>
      </div>
    );
  }

  /* ── QUIZ SCREEN ────────────────────────────────────── */
  if (screen === 'quiz') {
    const q        = questions[current];
    const progress = ((current + 1) / questions.length) * 100;

    // Timer ring
    const r            = 28;
    const circ         = 2 * Math.PI * r;
    const dashOffset   = circ - (timeLeft / TIMER_MAX) * circ;
    const timerColour  = timeLeft > 10 ? '#7c3aed' : timeLeft > 5 ? '#f59e0b' : '#ef4444';

    return (
      <div className="min-h-[calc(100vh-65px)] flex items-center justify-center p-4">
        <div className="fade-up w-full max-w-2xl bg-[#13131f] border border-[#2a2a42]
                        rounded-3xl p-7 shadow-[0_28px_70px_rgba(0,0,0,.5)]">

          {/* Progress bar */}
          <div className="flex items-center justify-between mb-2 text-xs text-slate-500 font-medium">
            <span>{category.name}</span>
            <span>{current + 1} / {questions.length}</span>
          </div>
          <div className="w-full h-1 bg-[#2a2a42] rounded-full mb-5 overflow-hidden">
            <div
              className="h-full rounded-full bg-violet-500 transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>

          {/* Header row */}
          <div className="flex items-center justify-between mb-4">
            <DifficultyPill level={q.difficulty} />

            {/* Timer ring */}
            <svg width="70" height="70" className="timer-ring -rotate-90">
              <circle cx="35" cy="35" r={r} fill="none"
                      strokeWidth="4" stroke="#2a2a42" />
              <circle cx="35" cy="35" r={r} fill="none"
                      strokeWidth="4"
                      stroke={timerColour}
                      strokeDasharray={circ}
                      strokeDashoffset={dashOffset}
                      strokeLinecap="round" />
              <text x="35" y="35"
                    textAnchor="middle" dominantBaseline="central"
                    className="rotate-90"
                    style={{ transform: 'rotate(90deg)', transformOrigin: '35px 35px',
                             fill: timerColour, fontSize: 14, fontWeight: 700 }}>
                {timeLeft}
              </text>
            </svg>
          </div>

          {/* Question */}
          <p className="text-base sm:text-lg font-semibold text-white mb-5 leading-snug">
            {q.question}
          </p>

          {/* Options */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {LETTERS.map(letter => {
              const isChosen   = answered && letter === chosen;
              const isCorrectL = answered && letter === correctAnswer;
              const isWrong    = isChosen && letter !== correctAnswer;

              let cls = 'border-[#2a2a42] bg-[#1c1c2e] text-slate-300 hover:border-violet-500/50 hover:text-white';
              if (isCorrectL) cls = 'border-emerald-500 bg-emerald-500/10 text-emerald-300';
              else if (isWrong) cls = 'border-red-500 bg-red-500/10 text-red-300';

              return (
                <button
                  key={letter}
                  disabled={answered}
                  onClick={() => submitAnswer(letter)}
                  className={`opt-btn text-left p-3.5 rounded-xl border text-sm
                              font-medium transition-all ${cls}
                              disabled:cursor-not-allowed`}
                >
                  <span className="inline-flex w-6 h-6 items-center justify-center
                                   rounded-md bg-[#2a2a42] text-xs font-bold mr-2.5">
                    {letter}
                  </span>
                  {q.options[letter]}
                </button>
              );
            })}
          </div>

          {/* Feedback banner */}
          {answered && (
            <div className={`mt-4 px-4 py-3 rounded-xl text-sm font-medium
              ${feedback === 'correct'
                ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-300'
                : 'bg-red-500/10 border border-red-500/30 text-red-300'}`}>
              {feedback === 'correct'
                ? '✅ Correct!'
                : feedback === 'timeout'
                  ? `⏰ Time's up! Correct answer: ${correctAnswer} — ${correctText}`
                  : `❌ Wrong! Correct answer: ${correctAnswer} — ${correctText}`}
            </div>
          )}

          {answered && (
            <button
              onClick={nextQuestion}
              className="mt-4 w-full py-3 rounded-xl font-bold bg-violet-700
                         hover:bg-violet-600 text-white transition-all
                         hover:-translate-y-0.5 hover:shadow-lg hover:shadow-violet-900/40"
            >
              {current + 1 < questions.length ? 'Next Question →' : 'See Results 🏁'}
            </button>
          )}
        </div>
      </div>
    );
  }

  /* ── RESULT SCREEN ──────────────────────────────────── */
  return (
    <div className="min-h-[calc(100vh-65px)] flex items-center justify-center p-4">
      <div className="fade-up w-full max-w-md bg-[#13131f] border border-[#2a2a42]
                      rounded-3xl p-8 shadow-[0_32px_80px_rgba(0,0,0,.5)] text-center">
        <div className="text-6xl mb-3">{emoji}</div>
        <h2 className="text-2xl font-extrabold mb-1">{title}</h2>
        <p className="text-slate-400 mb-6">{sub}</p>

        {/* Score arc */}
        <div className="relative w-36 h-36 mx-auto mb-6">
          <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
            <circle cx="60" cy="60" r="50" fill="none"
                    strokeWidth="10" stroke="#2a2a42" />
            <circle cx="60" cy="60" r="50" fill="none"
                    strokeWidth="10" stroke="#7c3aed"
                    strokeLinecap="round"
                    strokeDasharray={`${2 * Math.PI * 50}`}
                    strokeDashoffset={`${2 * Math.PI * 50 * (1 - pct / 100)}`}
                    className="score-arc" />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-3xl font-extrabold text-white">{pct}%</span>
            <span className="text-xs text-slate-500">{score}/{questions.length}</span>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 mb-6 text-center">
          {[
            { label: 'Correct',  val: score,                    color: 'text-emerald-400' },
            { label: 'Wrong',    val: wrongCount,               color: 'text-red-400' },
            { label: 'Time',     val: `${totalTime}s`,          color: 'text-amber-400' },
          ].map(({ label, val, color }) => (
            <div key={label} className="p-3 bg-[#1c1c2e] rounded-xl border border-[#2a2a42]">
              <div className={`text-xl font-extrabold ${color}`}>{val}</div>
              <div className="text-xs text-slate-500">{label}</div>
            </div>
          ))}
        </div>

        <button
          onClick={() => navigate('/leaderboard')}
          className="w-full py-3 mb-2 rounded-xl font-bold bg-violet-700
                     hover:bg-violet-600 text-white transition-all
                     hover:-translate-y-0.5 hover:shadow-lg hover:shadow-violet-900/40"
        >
          🏆 View Leaderboard
        </button>
        <button
          onClick={() => { setScreen('setup'); setQuestions([]); setCurrent(0); setScore(0); }}
          className="w-full py-2.5 rounded-xl text-sm font-medium
                     bg-[#1c1c2e] text-slate-400 hover:text-white
                     border border-[#2a2a42] transition-colors"
        >
          Retake Quiz
        </button>
        <button
          onClick={() => navigate('/')}
          className="w-full mt-2 py-2.5 rounded-xl text-sm font-medium
                     text-slate-500 hover:text-white transition-colors"
        >
          ← Home
        </button>
      </div>
    </div>
  );
}
