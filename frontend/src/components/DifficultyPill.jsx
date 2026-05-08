const STYLES = {
  easy:   'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  medium: 'bg-amber-500/15   text-amber-400   border-amber-500/30',
  hard:   'bg-red-500/15     text-red-400     border-red-500/30',
  all:    'bg-violet-500/15  text-violet-400  border-violet-500/30',
}

export default function DifficultyPill({ level, className = '' }) {
  return (
    <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold
                      border capitalize ${STYLES[level] ?? STYLES.all} ${className}`}>
      {level}
    </span>
  )
}