// src/App.jsx
import { useEffect } from 'react';
import { Routes, Route } from 'react-router-dom';
import { useUser } from '@clerk/clerk-react';
import Navbar      from './components/Navbar.jsx';
import Home        from './pages/Home.jsx';
import Quiz        from './pages/Quiz.jsx';
import Leaderboard from './pages/Leaderboard.jsx';
import { syncUser } from './api.js';

export default function App() {
  const { isLoaded, isSignedIn, user } = useUser();

  // Sync Clerk user into MySQL on every sign-in
  useEffect(() => {
    if (!isLoaded || !isSignedIn || !user) return;
    syncUser({
      clerk_id:  user.id,
      email:     user.primaryEmailAddress?.emailAddress || '',
      full_name: user.fullName || '',
      username:  user.username || '',
    }).catch(err => console.error('User sync failed:', err.message));
  }, [isLoaded, isSignedIn, user]);

  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/"                 element={<Home />} />
        <Route path="/quiz/:categoryId" element={<Quiz />} />
        <Route path="/leaderboard"      element={<Leaderboard />} />
      </Routes>
    </>
  );
}
