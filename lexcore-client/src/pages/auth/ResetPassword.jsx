import { useState } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { Eye, EyeOff, AlertCircle, CheckCircle2 } from 'lucide-react'
import { GeoBackground, AuthCard, AuthLogo, AuthInput } from './Login'
import { PasswordStrength } from './Register'
import api from '../../api/axios'

const RULES = [
  { id: 'length',  label: 'At least 10 characters',  test: p => p.length >= 10 },
  { id: 'upper',   label: 'One uppercase letter',     test: p => /[A-Z]/.test(p) },
  { id: 'number',  label: 'One number',               test: p => /[0-9]/.test(p) },
  { id: 'special', label: 'One special character',    test: p => /[^A-Za-z0-9]/.test(p) },
]

export default function ResetPassword() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')
  const type  = searchParams.get('type') // 'firm' or 'client'

  const [password, setPassword]       = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError]             = useState('')
  const [success, setSuccess]         = useState('')
  const [loading, setLoading]         = useState(false)

  if (!token) {
    return (
      <GeoBackground>
        <AuthCard>
          <div className="text-center py-8">
            <AlertCircle size={48} className="mx-auto mb-3 text-red-400" />
            <p className="text-gray-700 font-medium">Invalid reset link.</p>
            <Link to="/login" className="text-sm mt-3 inline-block"
              style={{ color: '#D4A017' }}>Back to login</Link>
          </div>
        </AuthCard>
      </GeoBackground>
    )
  }

  const allRulesPassed = RULES.every(r => r.test(password))

  const handleSubmit = async e => {
    e.preventDefault()
    if (!allRulesPassed) {
      setError('Password does not meet all requirements.')
      return
    }

    setLoading(true)
    setError('')
    try {
      const endpoint = type === 'client'
        ? '/client/auth/reset-password'
        : '/auth/reset-password'

      const { data } = await api.post(endpoint, { token, newPassword: password })
      setSuccess(data.message)
      setTimeout(() => navigate(type === 'client' ? '/client/login' : '/login'), 2500)
    } catch (err) {
      setError(err.response?.data?.message ?? 'Failed to reset password. The link may have expired.')
    } finally {
      setLoading(false)
    }
  }

  const inputClass = `w-full px-4 py-3 bg-gray-50 border rounded-xl text-sm focus:outline-none
    focus:ring-2 focus:border-transparent transition
    ${error ? 'border-red-400 focus:ring-red-300' : 'border-gray-200 focus:ring-amber-400'}`

  return (
    <GeoBackground>
      <AuthLogo subtitle={type === 'client' ? 'Client Portal' : 'Law Firm Portal'} />
      <AuthCard>
        <h1 className="text-xl font-bold text-gray-900 mb-1">Set new password</h1>
        <p className="text-gray-500 text-sm mb-6">Enter your new password below.</p>

        {error && (
          <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-xl mb-4">
            <AlertCircle size={16} />{error}
          </div>
        )}

        {success ? (
          <div className="flex flex-col items-center gap-3 py-6 text-center">
            <CheckCircle2 size={48} className="text-green-500" />
            <p className="text-gray-700 font-medium">{success}</p>
            <p className="text-gray-400 text-sm">Redirecting you to login...</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <AuthInput label="New Password">
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={e => { setPassword(e.target.value); setError('') }}
                  placeholder="••••••••"
                  className={inputClass} />
                <button type="button" onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              <PasswordStrength password={password} />
            </AuthInput>

            <button type="submit" disabled={loading || !allRulesPassed}
              className="w-full py-3 rounded-xl font-bold text-sm text-white disabled:opacity-50 mt-2"
              style={{ background: '#D4A017' }}>
              {loading ? 'Resetting...' : 'Reset Password'}
            </button>
          </form>
        )}
      </AuthCard>
    </GeoBackground>
  )
}