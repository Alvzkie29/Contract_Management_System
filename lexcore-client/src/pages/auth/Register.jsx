import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Eye, EyeOff, AlertCircle, CheckCircle2 } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { useGoogleReCaptcha } from 'react-google-recaptcha-v3'
import { GeoBackground, AuthCard, AuthLogo, AuthInput } from './Login'
import api from '../../api/axios'

// Password rules for firm users
const RULES = [
  { id: 'length',    label: 'At least 10 characters',       test: p => p.length >= 10 },
  { id: 'upper',     label: 'One uppercase letter',          test: p => /[A-Z]/.test(p) },
  { id: 'number',    label: 'One number',                    test: p => /[0-9]/.test(p) },
  { id: 'special',   label: 'One special character',         test: p => /[^A-Za-z0-9]/.test(p) },
]

export function PasswordStrength({ password }) {
  if (!password) return null
  const passed = RULES.filter(r => r.test(password)).length
  const colors = ['#ef4444', '#f97316', '#eab308', '#22c55e']
  const labels = ['Weak', 'Fair', 'Good', 'Strong']

  return (
    <div className="mt-2 space-y-2">
      {/* Strength bar */}
      <div className="flex gap-1">
        {RULES.map((_, i) => (
          <div key={i} className="h-1 flex-1 rounded-full transition-all duration-300"
            style={{ background: i < passed ? colors[passed - 1] : '#e5e7eb' }} />
        ))}
      </div>
      <p className="text-xs font-medium" style={{ color: passed > 0 ? colors[passed - 1] : '#9ca3af' }}>
        {passed > 0 ? labels[passed - 1] : ''}
      </p>
      {/* Rule checklist */}
      <ul className="space-y-1">
        {RULES.map(rule => {
          const ok = rule.test(password)
          return (
            <li key={rule.id} className="flex items-center gap-1.5 text-xs transition-colors"
              style={{ color: ok ? '#16a34a' : '#9ca3af' }}>
              <CheckCircle2 size={11} className={ok ? 'text-green-500' : 'text-gray-300'} />
              {rule.label}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export default function Register() {
  const navigate = useNavigate()
  const { login } = useAuth()
  const { executeRecaptcha } = useGoogleReCaptcha()

  const [form, setForm] = useState({ fullName: '', email: '', password: '', role: 'Lawyer', tenantId: '' })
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
    if (!form.tenantId.trim())
      errs.tenantId = 'Firm ID is required.'
    if (!form.fullName.trim() || form.fullName.trim().length < 2)
      errs.fullName = 'Full name must be at least 2 characters.'
    if (!form.email.trim())
      errs.email = 'Email is required.'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
      errs.email = 'Enter a valid email address.'
    const allRulesPassed = RULES.every(r => r.test(form.password))
    if (!allRulesPassed)
      errs.password = 'Password does not meet all requirements.'
    return errs
  }

  const handleSubmit = async e => {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length > 0) { setFieldErrors(errs); return }

    setLoading(true)
    setError('')
    try {
      const recaptchaToken = await executeRecaptcha('firm_register')
      const { data } = await api.post('/auth/register', { ...form, recaptchaToken })
      login({ fullName: data.fullName, email: data.email, role: data.role, tenantId: data.tenantId }, data.token)
      navigate('/dashboard')
    } catch (err) {
      setError(err.response?.data?.message ?? 'Registration failed.')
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
        <h1 className="text-xl font-bold text-gray-900 mb-1">Create firm account</h1>
        <p className="text-gray-500 text-sm mb-6">Register as a member of your law firm</p>

        {error && (
          <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-xl mb-4">
            <AlertCircle size={16} />{error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <AuthInput label="Firm ID" hint="Contact your LexCore administrator for your Firm ID" error={fieldErrors.tenantId}>
            <input name="tenantId" value={form.tenantId} onChange={handleChange}
              placeholder="67f2ac6f-c1da-46e0-..."
              className={inputClass('tenantId')} />
          </AuthInput>

          <AuthInput label="Full Name" error={fieldErrors.fullName}>
            <input name="fullName" value={form.fullName} onChange={handleChange}
              placeholder="Atty. Juan Dela Cruz"
              className={inputClass('fullName')} />
          </AuthInput>

          <AuthInput label="Email Address" error={fieldErrors.email}>
            <input type="email" name="email" value={form.email} onChange={handleChange}
              placeholder="you@yourfirm.com"
              className={inputClass('email')} />
          </AuthInput>

          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Role</label>
            <select name="role" value={form.role} onChange={handleChange}
              className={inputClass('role')}>
              <option value="Lawyer">Lawyer</option>
              <option value="Staff">Staff</option>
              <option value="Admin">Admin</option>
            </select>
          </div>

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
            <PasswordStrength password={form.password} />
          </AuthInput>

          <button type="submit" disabled={loading}
            className="w-full py-3 rounded-xl font-bold text-sm text-white disabled:opacity-50 mt-2"
            style={{ background: '#D4A017' }}>
            {loading ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <div className="mt-5 text-center text-sm text-gray-500 space-y-2">
          <p>Already have an account?{' '}
            <Link to="/login" className="font-semibold" style={{ color: '#D4A017' }}>Sign in</Link>
          </p>
          <p>Looking for legal help?{' '}
            <Link to="/client/register" className="font-semibold" style={{ color: '#D4A017' }}>Client registration</Link>
          </p>
          <p><Link to="/" className="text-gray-400 hover:text-gray-600 text-xs">← Back to home</Link></p>
        </div>
      </AuthCard>
    </GeoBackground>
  )
}