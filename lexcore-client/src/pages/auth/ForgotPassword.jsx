import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertCircle, CheckCircle2, ArrowLeft } from 'lucide-react'
import { GeoBackground, AuthCard, AuthLogo, AuthInput } from './Login'
import api from '../../api/axios'

export default function ForgotPassword() {
  const [form, setForm] = useState({ email: '', firmCode: '' })
  const [fieldErrors, setFieldErrors] = useState({})
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)
  const [isClient, setIsClient] = useState(false)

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
    if (!isClient && (!form.firmCode.trim() || form.firmCode.trim().length !== 6))
      errs.firmCode = 'Firm Code must be exactly 6 characters.'
    return errs
  }

  const handleSubmit = async e => {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length > 0) { setFieldErrors(errs); return }

    setLoading(true)
    setError('')
    try {
      const endpoint = isClient
        ? '/client/auth/forgot-password'
        : '/auth/forgot-password'
      const payload = isClient
        ? { email: form.email }
        : { email: form.email, firmCode: form.firmCode.toUpperCase().trim() }

      const { data } = await api.post(endpoint, payload)
      setSuccess(data.message)
    } catch (err) {
      setError(err.response?.data?.message ?? 'Something went wrong. Please try again.')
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
      <AuthLogo subtitle={isClient ? 'Client Portal' : 'Law Firm Portal'} />
      <AuthCard>
        <h1 className="text-xl font-bold text-gray-900 mb-1">Forgot password</h1>
        <p className="text-gray-500 text-sm mb-6">
          Enter your details and we'll send you a reset link.
        </p>

        {/* Toggle firm / client */}
        <div className="flex gap-2 mb-6 p-1 bg-gray-100 rounded-xl">
          <button type="button"
            onClick={() => { setIsClient(false); setError(''); setSuccess('') }}
            className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${
              !isClient ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'}`}>
            Firm User
          </button>
          <button type="button"
            onClick={() => { setIsClient(true); setError(''); setSuccess('') }}
            className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${
              isClient ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'}`}>
            Client
          </button>
        </div>

        {error && (
          <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-xl mb-4">
            <AlertCircle size={16} />{error}
          </div>
        )}

        {success ? (
          <div className="flex flex-col items-center gap-3 py-6 text-center">
            <CheckCircle2 size={48} className="text-green-500" />
            <p className="text-gray-700 font-medium">{success}</p>
            <p className="text-gray-400 text-sm">Check your inbox and follow the link in the email.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {!isClient && (
              <AuthInput label="Firm Code" error={fieldErrors.firmCode}>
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
            )}

            <AuthInput label="Email Address" error={fieldErrors.email}>
              <input type="email" name="email" value={form.email} onChange={handleChange}
                placeholder="you@yourfirm.com"
                className={inputClass('email')} />
            </AuthInput>

            <button type="submit" disabled={loading}
              className="w-full py-3 rounded-xl font-bold text-sm text-white disabled:opacity-50 mt-2"
              style={{ background: '#D4A017' }}>
              {loading ? 'Sending...' : 'Send Reset Link'}
            </button>
          </form>
        )}

        <div className="mt-5 text-center space-y-2">
          <Link to={isClient ? '/client/login' : '/login'}
            className="inline-flex items-center gap-1 text-sm text-gray-400 hover:text-gray-600">
            <ArrowLeft size={14} /> Back to login
          </Link>
        </div>
      </AuthCard>
    </GeoBackground>
  )
}