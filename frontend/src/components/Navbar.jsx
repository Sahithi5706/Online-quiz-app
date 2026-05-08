// Navbar.jsx
import { useNavigate, useLocation } from 'react-router-dom' 
import { SignInButton, UserButton, useUser } from '@clerk/clerk-react'

const NAV_LINKS = [
  { label: 'Home', path: '/' },
  { label: '🏆 Leaderboard', path: '/leaderboard' },
]

export default function Navbar() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const { isLoaded, user } = useUser() // Check if Clerk is ready and user is logged in

  return (
    <nav className="sticky top-0 z-50 flex items-center justify-between px-6 py-3.5
                    bg-[#0a0a14]/80 backdrop-blur-xl border-b border-[#2a2a42]">

      {/* Logo */}
      <button
        onClick={() => navigate('/')}
        className="text-xl font-extrabold tracking-tight text-white hover:text-violet-400 transition-colors"
      >
        ⚡ Quiz<span className="text-violet-400">App</span>
      </button>

      {/* Navigation Links */}
      <div className="flex items-center gap-2">
        {NAV_LINKS.map(({ label, path }) => (
          <button
            key={path}
            onClick={() => navigate(path)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors
              ${pathname === path
                ? 'bg-[#1c1c2e] text-white'
                : 'text-slate-400 hover:text-white hover:bg-[#1c1c2e]'}`}
          >
            {label}
          </button>
        ))}

        {/* Clerk Authentication Buttons */}
        {isLoaded && (
          user ? (
            <div className="ml-2">
              <UserButton afterSignOutUrl="/" /> {/* Shows avatar + logout */}
            </div>
          ) : (
            <SignInButton mode="modal">
              <button className="ml-2 px-4 py-1.5 rounded-lg text-sm font-semibold
                                 bg-violet-700 hover:bg-violet-600 text-white transition-all
                                 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-violet-900/40">
                Sign In
              </button>
            </SignInButton>
          )
        )}
      </div>
    </nav>
  )
}