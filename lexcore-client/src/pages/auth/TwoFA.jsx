import { useState } from 'react'
import { useNavigate, useLocation, Link } from 'react-router-dom'
import { Shield, AlertCircle } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { GeoBackground, AuthCard, AuthLogo } from './Login'
import api from '../../api/axios'

export default function TwoFA() {
  const navigate  = useNavigate()
  const location  = useLocation()
  const { login } = useAuth()
  const { email, firmCode } = location.state || {}
  const [code, setCode]       = useState('')
  const [error, setError]     = useState('')
  const [loading, setLoading] = useState(false)

  if (!email || !tenantId) {
    navigate('/login')
    return null
  }

  const handleSubmit = async e => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const { data } = await api.post('/auth/verify-2fa', {
        email,
        firmCode,
        code: form.code
      })
      login({ fullName: data.fullName, email: data.email, role: data.role, tenantId: data.tenantId }, data.token)
      navigate('/dashboard')
    } catch (err) {
      setError(err.response?.data?.message ?? 'Invalid or expired code.')
      setCode('')
    } finally {
      setLoading(false)
    }
  }

  return (
    <GeoBackground>
      <AuthLogo subtitle="Two-Factor Authentication" />
      <AuthCard>
        <div className="text-center mb-6">
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4"
            style={{ background: '#fffbeb' }}>
            <Shield size={28} style={{ color: '#D4A017' }} />
          </div>
          <h1 className="text-xl font-bold text-gray-900 mb-1">Check your email</h1>
          <p className="text-gray-500 text-sm">
            We sent a 6-digit code to<br />
            <span className="font-semibold text-gray-700">{email}</span>
          </p>
        </div>

        {error && (
          <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-xl mb-4">
            <AlertCircle size={16} />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5 text-center">
              Verification Code
            </label>
            <input
              type="text"
              value={code}
              onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="000000"
              required
              maxLength={6}
              className="w-full px-4 py-4 bg-gray-50 border border-gray-200 rounded-xl text-center text-3xl font-mono tracking-widest focus:outline-none focus:ring-2 focus:border-transparent transition"
            />
            <p className="text-xs text-gray-400 mt-1 text-center">Code expires in 10 minutes</p>
          </div>
          <button type="submit" disabled={loading || code.length !== 6}
            className="w-full py-3 rounded-xl font-bold text-sm text-white disabled:opacity-50"
            style={{ background: '#D4A017' }}>
            {loading ? 'Verifying...' : 'Verify Code'}
          </button>
        </form>

        <div className="mt-5 text-center text-sm text-gray-500 space-y-2">
          <p>Didn't receive a code?{' '}
            <button onClick={() => navigate('/login')} className="font-semibold" style={{ color: '#D4A017' }}>
              Try logging in again
            </button>
          </p>
          <p><Link to="/" className="text-gray-400 hover:text-gray-600 text-xs">← Back to home</Link></p>
        </div>
      </AuthCard>
    </GeoBackground>
  )
}