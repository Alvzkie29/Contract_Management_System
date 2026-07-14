import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Eye, EyeOff, AlertCircle, Scale } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { useGoogleReCaptcha } from 'react-google-recaptcha-v3'
import api from '../../api/axios'

export function GeoBackground({ children }) {
  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12 relative overflow-hidden"
      style={{ background: '#1a1a2e' }}>
      <svg className="absolute inset-0 w-full h-full opacity-[0.06] pointer-events-none"
        viewBox="0 0 800 600" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice">
        <line x1="0" y1="0" x2="800" y2="600" stroke="white" strokeWidth="1"/>
        <line x1="200" y1="0" x2="800" y2="450" stroke="white" strokeWidth="1"/>
        <line x1="400" y1="0" x2="800" y2="300" stroke="white" strokeWidth="1"/>
        <line x1="600" y1="0" x2="800" y2="150" stroke="white" strokeWidth="1"/>
        <line x1="0" y1="150" x2="600" y2="600" stroke="white" strokeWidth="1"/>
        <line x1="0" y1="300" x2="400" y2="600" stroke="white" strokeWidth="1"/>
        <line x1="0" y1="450" x2="200" y2="600" stroke="white" strokeWidth="1"/>
        <circle cx="400" cy="300" r="250" fill="none" stroke="white" strokeWidth="1"/>
        <circle cx="400" cy="300" r="180" fill="none" stroke="white" strokeWidth="1"/>
        <circle cx="400" cy="300" r="110" fill="none" stroke="white" strokeWidth="1"/>
        <circle cx="400" cy="300" r="50" fill="none" stroke="white" strokeWidth="1"/>
      </svg>
      <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(212,160,23,0.12) 0%, transparent 70%)' }} />
      <div className="absolute -bottom-32 -right-32 w-96 h-96 rounded-full pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(212,160,23,0.08) 0%, transparent 70%)' }} />
      <div className="relative z-10 w-full max-w-md">{children}</div>
    </div>
  )
}

export function AuthCard({ children }) {
  return (
    <div className="rounded-2xl p-8 shadow-2xl"
      style={{ background: 'rgba(255,255,255,0.97)', border: '1px solid rgba(255,255,255,0.1)' }}>
      {children}
    </div>
  )
}

export function AuthLogo({ subtitle }) {
  return (
    <div className="text-center mb-6">
      <div className="inline-flex items-center gap-2 mb-1">
        <Scale style={{ color: '#D4A017' }} size={28} />
        <span className="text-3xl font-bold">
          <span className="text-gray-400">Lex</span>
          <span style={{ color: '#D4A017' }}>Core</span>
        </span>
      </div>
      {subtitle && <p className="text-gray-500 text-sm">{subtitle}</p>}
    </div>
  )
}

// Shared input field component
export function AuthInput({ label, hint, error, children }) {
  return (
    <div>
      <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
        {label}
      </label>
      {children}
      {hint && !error && <p className="text-xs text-gray-400 mt-1">{hint}</p>}
      {error && <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
        <AlertCircle size={11} /> {error}
      </p>}
    </div>
  )
}

export default function Login() {
  const navigate = useNavigate()
  const { login } = useAuth()
  const { executeRecaptcha } = useGoogleReCaptcha()

  const [form, setForm] = useState({ email: '', password: '', firmCode: '' })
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
    if (!form.firmCode.trim() || form.firmCode.trim().length !== 6)
      errs.firmCode = 'Firm Code must be exactly 6 characters.'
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
      const recaptchaToken = await executeRecaptcha('firm_login')
      const { data } = await api.post('/auth/login', {
        ...form,
        firmCode: form.firmCode.toUpperCase().trim(),
        recaptchaToken
      })
      if (data.requires2FA) {
        navigate('/login/2fa', { state: { email: form.email, firmCode: form.firmCode.toUpperCase().trim() } })
        return
      }
      login({ fullName: data.fullName, email: data.email, role: data.role, tenantId: data.tenantId }, data.token)
      navigate('/dashboard')
    } catch (err) {
      setError(err.response?.data?.message ?? 'Login failed. Please check your credentials.')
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
      <AuthLogo subtitle="Law Firm Portal" />
      <AuthCard>
        <h1 className="text-xl font-bold text-gray-900 mb-1">Welcome back</h1>
        <p className="text-gray-500 text-sm mb-6">Sign in to your firm account</p>

        {error && (
          <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-xl mb-4">
            <AlertCircle size={16} />{error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <AuthInput label="Firm Code" hint="6-character code provided by your firm administrator" error={fieldErrors.firmCode}>
            <input
              name="firmCode"
              value={form.firmCode}
              onChange={handleChange}
              placeholder="e.g. SLZMBN"
              maxLength={6}
              className={inputClass('firmCode')}
              style={{ textTransform: 'uppercase', letterSpacing: '0.15em' }}
            />
          </AuthInput>

          <AuthInput label="Email Address" error={fieldErrors.email}>
            <input type="email" name="email" value={form.email} onChange={handleChange}
              placeholder="you@yourfirm.com"
              className={inputClass('email')} />
          </AuthInput>

          <AuthInput label="Password" error={fieldErrors.password}>
            <div className="relative">
              <input type={showPassword ? 'text' : 'password'} name="password"
                value={form.password} onChange={handleChange} placeholder="••••••••"
                className={inputClass('password')} />
              <button type="button" onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                {!showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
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
            className="w-full py-3 rounded-xl font-bold text-sm text-white disabled:opacity-50 mt-2 transition-opacity"
            style={{ background: '#D4A017' }}>
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        <div className="mt-5 text-center text-sm text-gray-500 space-y-2">
          <p>Looking for legal help?{' '}
            <Link to="/client/login" className="font-semibold" style={{ color: '#D4A017' }}>Client login</Link>
          </p>
          <p><Link to="/" className="text-gray-400 hover:text-gray-600 text-xs">← Back to home</Link></p>
        </div>
      </AuthCard>
    </GeoBackground>
  )
}