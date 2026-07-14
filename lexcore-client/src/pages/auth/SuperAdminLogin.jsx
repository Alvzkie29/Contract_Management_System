import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Eye, EyeOff, AlertCircle, Shield } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { GeoBackground, AuthCard, AuthLogo } from './Login'
import api from '../../api/axios'

export default function SuperAdminLogin() {
  const navigate = useNavigate()
  const { login } = useAuth()
  const [form, setForm]           = useState({ email: '', password: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError]         = useState('')
  const [loading, setLoading]     = useState(false)

  const handleSubmit = async e => {
    e.preventDefault()
    setLoading(true)
    try {
      const { data } = await api.post('/superadmin/auth/login', form)
      login({ fullName: data.fullName, email: data.email, role: 'SuperAdmin' }, data.token)
      navigate('/superadmin/tenants')
    } catch (err) {
      setError(err.response?.data?.message ?? 'Login failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <GeoBackground>
      <div className="text-center mb-6">
        <div className="text-3xl font-bold mb-1">
          <span className="text-gray-400">Lex</span>
          <span style={{ color: '#D4A017' }}>Core</span>
        </div>
        <div className="inline-flex items-center gap-1.5 text-gray-500 text-sm">
          <Shield size={14} />
          Super Admin Portal
        </div>
      </div>
      <AuthCard>
        <h1 className="text-xl font-bold text-gray-900 mb-1">Admin Access</h1>
        <p className="text-gray-500 text-sm mb-6">Restricted to LexCore platform administrators</p>

        {error && (
          <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-xl mb-4">
            <AlertCircle size={16} />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Email</label>
            <input type="email" value={form.email}
              onChange={e => setForm({...form, email: e.target.value})}
              required placeholder="admin@lexcore.com"
              className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:border-transparent transition" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Password</label>
            <div className="relative">
              <input type={showPassword ? 'text' : 'password'} value={form.password}
                onChange={e => setForm({...form, password: e.target.value})}
                required placeholder="••••••••"
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:border-transparent transition pr-10" />
              <button type="button" onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>
          <button type="submit" disabled={loading}
            className="w-full py-3 rounded-xl font-bold text-sm text-white disabled:opacity-50 mt-2"
            style={{ background: '#D4A017' }}>
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
        </form>
      </AuthCard>
    </GeoBackground>
  )
}