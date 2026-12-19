import { HashRouter, Route, Routes, useLocation } from 'react-router-dom'
import { useAuth } from './lib/auth'
import { BottomNav } from './components/BottomNav'
import Home from './pages/Home'
import CalendarPage from './pages/CalendarPage'
import Leaderboard from './pages/Leaderboard'
import Characters from './pages/Characters'
import Profile from './pages/Profile'
import Login from './pages/Login'
import Play from './pages/Play'
import './App.css'

function Shell() {
  const { session, loading } = useAuth()
  const { pathname } = useLocation()
  if (loading) return <div className="page page--center"><p className="muted">Chargement…</p></div>
  if (!session) return <Login />
  return (
    <>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/calendrier" element={<CalendarPage />} />
        <Route path="/classement" element={<Leaderboard />} />
        <Route path="/personnages" element={<Characters />} />
        <Route path="/profil" element={<Profile />} />
        <Route path="/jouer" element={<Play />} />
        <Route path="*" element={<Home />} />
      </Routes>
      {pathname !== '/jouer' && <BottomNav />}
    </>
  )
}

export default function App() {
  return (
    <HashRouter>
      <Shell />
    </HashRouter>
  )
}
