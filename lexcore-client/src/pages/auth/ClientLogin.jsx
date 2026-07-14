import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Eye, EyeOff, AlertCircle } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { useGoogleReCaptcha } from 'react-google-recaptcha-v3'
import { GeoBackground, AuthCard, AuthLogo, AuthInput } from './Login'
import api from '../../api/axios'

export default function ClientLogin() {
  const navigate = useNavigate()
  const { login } = useAuth()
  const { executeRecaptcha } = useGoogleReCaptcha()

  const [form, setForm] = useState({ email: '', password: '' })
  const [fieldErrors, setFieldErrors] = useState({})
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleChange = e => {
    setForm({ ...form, [e.target.name]: e.target.value })
    setFieldErrors(prev => ({ ...prev, [e.target.name]: '' }))
    setError('')
  }

  const validate = () => {
    const errs = {}
    if (!form.email.trim())
      errs.email = 'Email is required.'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
      errs.email = 'Enter a valid email address.'
    if (!form.password)
      errs.password = 'Password is required.'
    return errs
  }

  const handleSubmit = async e => {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length > 0) { setFieldErrors(errs); return }

    setLoading(true)
    setError('')
    try {
      const recaptchaToken = await executeRecaptcha('client_login')
      const { data } = await api.post('/client/auth/login', { ...form, recaptchaToken })
      login({ fullName: data.fullName, email: data.email, role: 'Client', clientId: data.clientId }, data.token)
      navigate('/client/dashboard')
    } catch (err) {
      setError(err.response?.data?.message ?? 'Login failed.')
    } finally {
      setLoading(false)
    }
  }

  const inputClass = (field) =>
    `w-full px-4 py-3 bg-gray-50 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:border-transparent transition ${
      fieldErrors[field] ? 'border-red-400 focus:ring-red-300' : 'border-gray-200 focus:ring-amber-400'
    }`

  return (
    <GeoBackground>
      <AuthLogo subtitle="Client Portal" />
      <AuthCard>
        <h1 className="text-xl font-bold text-gray-900 mb-1">Welcome back</h1>
        <p className="text-gray-500 text-sm mb-6">Sign in to your client account</p>

        {error && (
          <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-xl mb-4">
            <AlertCircle size={16} />{error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <AuthInput label="Email Address" error={fieldErrors.email}>
            <input type="email" name="email" value={form.email} onChange={handleChange}
              placeholder="juan@email.com"
              className={inputClass('email')} />
          </AuthInput>

          <AuthInput label="Password" error={fieldErrors.password}>
            <div className="relative">
              <input type={showPassword ? 'text' : 'password'} name="password"
                value={form.password} onChange={handleChange} placeholder="••••••••"
                className={inputClass('password')} />
              <button type="button" onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </AuthInput>

          <div className="text-right -mt-2">
            <Link to="/forgot-password"
              className="text-xs font-medium hover:underline"
              style={{ color: '#D4A017' }}>
              Forgot password?
            </Link>
          </div>

          <button type="submit" disabled={loading}
            className="w-full py-3 rounded-xl font-bold text-sm text-white disabled:opacity-50 mt-2"
            style={{ background: '#D4A017' }}>
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        <div className="mt-5 text-center text-sm text-gray-500 space-y-2">
          <p>Don't have an account?{' '}
            <Link to="/client/register" className="font-semibold" style={{ color: '#D4A017' }}>Create one free</Link>
          </p>
          <p>Are you a law firm?{' '}
            <Link to="/login" className="font-semibold" style={{ color: '#D4A017' }}>Firm login</Link>
          </p>
          <p><Link to="/" className="text-gray-400 hover:text-gray-600 text-xs">← Back to home</Link></p>
        </div>
      </AuthCard>
    </GeoBackground>
  )
}