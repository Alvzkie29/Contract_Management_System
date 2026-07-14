import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    const stored = localStorage.getItem('user')
    const token  = localStorage.getItem('token')
    if (stored && token) {
      setUser(JSON.parse(stored))
    }
    setLoading(false)
  }, [])

  const login = (userData, token) => {
    localStorage.setItem('token', token)
    localStorage.setItem('user', JSON.stringify(userData))
    setUser(userData)
  }

  const logout = useCallback(() => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    setUser(null)
    navigate('/', { replace: true })  // ← replace: true prevents back-button returning to protected page
  }, [navigate])

  const isFirmUser   = user?.role && ['Admin', 'Lawyer', 'Staff'].includes(user.role)
  const isClient     = user?.role === 'Client'
  const isSuperAdmin = user?.role === 'SuperAdmin'

  return (
    <AuthContext.Provider value={{
      user, login, logout, loading,
      isFirmUser, isClient, isSuperAdmin
    }}>
      {!loading && children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)