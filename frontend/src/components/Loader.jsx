export default function Loader({ text = 'Loading…' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3
                    min-h-[calc(100vh-65px)] text-slate-400">
      <div className="w-10 h-10 border-[3px] border-[#2a2a42] border-t-violet-500 spinner" />
      <p className="text-sm">{text}</p>
    </div>
  )
}