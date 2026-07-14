import { useNavigate } from 'react-router-dom'
import { Scale, LogOut, User } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'

export default function PublicNavbar() {
  const navigate = useNavigate()
  const { user, logout, isClient } = useAuth()

  return (
    <nav className="px-6 py-4 flex items-center justify-between sticky top-0 z-10"
      style={{ background: '#1a1a2e' }}>
      <button onClick={() => navigate('/')} className="flex items-center gap-2">
        <Scale style={{ color: '#D4A017' }} size={24} />
        <span className="text-xl font-bold">
          <span className="text-gray-400">Lex</span>
          <span style={{ color: '#D4A017' }}>Core</span>
        </span>
      </button>

      <div className="flex items-center gap-3">
        {user && isClient ? (
          // Logged in as client
          <>
            <button
              onClick={() => navigate('/client/dashboard')}
              className="flex items-center gap-2 text-sm transition-colors"
              style={{ color: 'rgba(255,255,255,0.8)' }}>
              <User size={15} />
              {user.fullName}
            </button>
            <button
              onClick={logout}
              className="flex items-center gap-2 text-sm px-4 py-2 rounded-lg font-semibold transition-colors"
              style={{ background: 'rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.8)' }}>
              <LogOut size={14} />
              Sign out
            </button>
          </>
        ) : (
          // Not logged in
          <>
            <button
              onClick={() => navigate('/client/login')}
              className="text-sm transition-colors"
              style={{ color: 'rgba(255,255,255,0.6)' }}>
              Sign in
            </button>
            <button
              onClick={() => navigate('/client/register')}
              className="text-sm px-4 py-2 rounded-lg font-semibold transition-colors"
              style={{ background: '#D4A017', color: '#1a1a2e' }}>
              Get Started
            </button>
          </>
        )}
      </div>
    </nav>
  )
}