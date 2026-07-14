import { useState } from 'react'
import { Shield, Check, AlertCircle, Eye, EyeOff, Lock, User, CheckCircle2 } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import api from '../../api/axios'
import Sidebar from '../../components/Sidebar'

const PW_RULES = [
  { id: 'length',  label: 'At least 10 characters',  test: p => p.length >= 10 },
  { id: 'upper',   label: 'One uppercase letter',     test: p => /[A-Z]/.test(p) },
  { id: 'number',  label: 'One number',               test: p => /[0-9]/.test(p) },
  { id: 'special', label: 'One special character',    test: p => /[^A-Za-z0-9]/.test(p) },
]

function PasswordStrength({ password }) {
  if (!password) return null
  const passed = PW_RULES.filter(r => r.test(password)).length
  const colors = ['#ef4444', '#f97316', '#eab308', '#22c55e']
  const labels = ['Weak', 'Fair', 'Good', 'Strong']
  return (
    <div className="mt-2 space-y-2">
      <div className="flex gap-1">
        {PW_RULES.map((_, i) => (
          <div key={i} className="h-1 flex-1 rounded-full transition-all duration-300"
            style={{ background: i < passed ? colors[passed - 1] : '#e5e7eb' }} />
        ))}
      </div>
      <p className="text-xs font-medium" style={{ color: passed > 0 ? colors[passed - 1] : '#9ca3af' }}>
        {passed > 0 ? labels[passed - 1] : ''}
      </p>
      <ul className="space-y-1">
        {PW_RULES.map(rule => {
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

export default function Profile() {
  const { user } = useAuth()

  // 2FA state
  const [twoFAEnabled, setTwoFAEnabled] = useState(false)
  const [twoFALoading, setTwoFALoading] = useState(false)
  const [twoFASuccess, setTwoFASuccess] = useState('')
  const [twoFAError, setTwoFAError]     = useState('')

  // Password change state
  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  })
  const [showCurrent, setShowCurrent]   = useState(false)
  const [showNew, setShowNew]           = useState(false)
  const [showConfirm, setShowConfirm]   = useState(false)
  const [pwLoading, setPwLoading]       = useState(false)
  const [pwSuccess, setPwSuccess]       = useState('')
  const [pwError, setPwError]           = useState('')
  const [pwFieldErrors, setPwFieldErrors] = useState({})

  async function handleToggle2FA() {
    setTwoFALoading(true)
    setTwoFAError('')
    setTwoFASuccess('')
    try {
      const { data } = await api.post('/auth/toggle-2fa', { enable: !twoFAEnabled })
      setTwoFAEnabled(!twoFAEnabled)
      setTwoFASuccess(data.message)
      setTimeout(() => setTwoFASuccess(''), 4000)
    } catch (err) {
      setTwoFAError(err.response?.data?.message ?? 'Failed to update 2FA.')
    } finally {
      setTwoFALoading(false)
    }
  }

  function validatePassword() {
    const errs = {}
    if (!pwForm.currentPassword)
      errs.currentPassword = 'Current password is required.'
    const allRulesPassed = PW_RULES.every(r => r.test(pwForm.newPassword))
    if (!allRulesPassed)
      errs.newPassword = 'Password does not meet all requirements.'
    if (!pwForm.confirmPassword)
      errs.confirmPassword = 'Please confirm your new password.'
    else if (pwForm.newPassword !== pwForm.confirmPassword)
      errs.confirmPassword = 'Passwords do not match.'
    return errs
  }

  async function handleChangePassword(e) {
    e.preventDefault()
    const errs = validatePassword()
    if (Object.keys(errs).length > 0) { setPwFieldErrors(errs); return }

    setPwLoading(true)
    setPwError('')
    setPwSuccess('')
    try {
      const { data } = await api.post('/auth/change-password', {
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword
      })
      setPwSuccess(data.message)
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
      setPwFieldErrors({})
      setTimeout(() => setPwSuccess(''), 5000)
    } catch (err) {
      setPwError(err.response?.data?.message ?? 'Failed to change password.')
    } finally {
      setPwLoading(false)
    }
  }

  const inputClass = (field) =>
    `w-full px-4 py-2.5 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:border-transparent transition ${
      pwFieldErrors[field]
        ? 'border-red-400 focus:ring-red-300'
        : 'border-gray-200 focus:ring-amber-400'
    }`

  return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar active="Profile" />
      <main className="md:ml-64 pt-16 md:pt-0 p-4 sm:p-6 lg:p-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">My Profile</h1>
          <p className="text-gray-500 text-sm mt-1">
            Manage your account settings and security
          </p>
        </div>

        {/* Account info */}
        <div className="bg-white rounded-2xl border border-gray-100 p-4 sm:p-6 mb-6">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-amber-50">
              <User size={18} className="text-amber-600" />
            </div>
            <h2 className="font-semibold text-gray-900 text-sm sm:text-base">Account Information</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
            {[
              { label: 'Full Name', value: user?.fullName },
              { label: 'Email',     value: user?.email },
              { label: 'Role',      value: user?.role },
              { label: 'Firm Code',   value: user?.tenantId },
            ].map(item => (
              <div key={item.label}>
                <p className="text-xs text-gray-400 uppercase tracking-wide mb-0.5">
                  {item.label}
                </p>
                <p className="text-sm font-medium text-gray-900 break-all">
                  {item.value}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Change Password */}
        <div className="bg-white rounded-2xl border border-gray-100 p-4 sm:p-6 mb-6">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-amber-50">
              <Lock size={18} className="text-amber-600" />
            </div>
            <div>
              <h2 className="font-semibold text-gray-900 text-sm sm:text-base">Change Password</h2>
              <p className="text-xs text-gray-400 mt-0.5">
                Update your password — must meet the security requirements below
              </p>
            </div>
          </div>

          {pwSuccess && (
            <div className="flex items-center gap-2 bg-green-50 border border-green-200 text-green-700 text-sm px-4 py-3 rounded-xl mb-4">
              <Check size={15} />{pwSuccess}
            </div>
          )}
          {pwError && (
            <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-xl mb-4">
              <AlertCircle size={15} />{pwError}
            </div>
          )}

          <form onSubmit={handleChangePassword} className="space-y-4" noValidate>
            {/* Current password */}
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                Current Password
              </label>
              <div className="relative">
                <input
                  type={showCurrent ? 'text' : 'password'}
                  value={pwForm.currentPassword}
                  onChange={e => { setPwForm({...pwForm, currentPassword: e.target.value}); setPwFieldErrors(p => ({...p, currentPassword: ''})) }}
                  placeholder="••••••••"
                  className={inputClass('currentPassword')} />
                <button type="button" onClick={() => setShowCurrent(!showCurrent)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                  {showCurrent ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {pwFieldErrors.currentPassword && (
                <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
                  <AlertCircle size={11} />{pwFieldErrors.currentPassword}
                </p>
              )}
            </div>

            <div className="flex flex-col sm:flex-row sm:grid sm:grid-cols-2 gap-4">
              {/* New password */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                  New Password
                </label>
                <div className="relative">
                  <input
                    type={showNew ? 'text' : 'password'}
                    value={pwForm.newPassword}
                    onChange={e => { setPwForm({...pwForm, newPassword: e.target.value}); setPwFieldErrors(p => ({...p, newPassword: ''})) }}
                    placeholder="••••••••"
                    className={inputClass('newPassword')} />
                  <button type="button" onClick={() => setShowNew(!showNew)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                    {showNew ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {pwFieldErrors.newPassword && (
                  <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
                    <AlertCircle size={11} />{pwFieldErrors.newPassword}
                  </p>
                )}
                <PasswordStrength password={pwForm.newPassword} />
              </div>

              {/* Confirm password */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                  Confirm New Password
                </label>
                <div className="relative">
                  <input
                    type={showConfirm ? 'text' : 'password'}
                    value={pwForm.confirmPassword}
                    onChange={e => { setPwForm({...pwForm, confirmPassword: e.target.value}); setPwFieldErrors(p => ({...p, confirmPassword: ''})) }}
                    placeholder="••••••••"
                    className={inputClass('confirmPassword')} />
                  <button type="button" onClick={() => setShowConfirm(!showConfirm)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                    {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {pwFieldErrors.confirmPassword && (
                  <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
                    <AlertCircle size={11} />{pwFieldErrors.confirmPassword}
                  </p>
                )}
                {/* Match indicator */}
                {pwForm.confirmPassword && pwForm.newPassword && (
                  <p className={`text-xs mt-1 flex items-center gap-1 ${
                    pwForm.newPassword === pwForm.confirmPassword ? 'text-green-600' : 'text-red-500'
                  }`}>
                    <CheckCircle2 size={11} />
                    {pwForm.newPassword === pwForm.confirmPassword ? 'Passwords match' : 'Passwords do not match'}
                  </p>
                )}
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button type="submit" disabled={pwLoading}
                className="w-full sm:w-auto px-4 sm:px-6 py-2.5 rounded-xl text-sm font-bold text-white disabled:opacity-50 transition-opacity bg-amber-600 hover:bg-amber-700">
                {pwLoading ? 'Updating...' : 'Update Password'}
              </button>
            </div>
          </form>
        </div>

        {/* 2FA */}
        <div className="bg-white rounded-2xl border border-gray-100 p-4 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${twoFAEnabled ? 'bg-green-50' : 'bg-gray-100'}`}>
                <Shield size={18} className={twoFAEnabled ? 'text-green-600' : 'text-gray-400'} />
              </div>
              <div>
                <h2 className="font-semibold text-gray-900 text-sm sm:text-base">Two-Factor Authentication</h2>
                <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
                  {twoFAEnabled
                    ? 'Your account is protected with 2FA. A code will be sent to your email on each login.'
                    : 'Add an extra layer of security. A verification code will be sent to your email when you sign in.'}
                </p>
              </div>
            </div>
            <button onClick={handleToggle2FA} disabled={twoFALoading}
              className={`flex-shrink-0 px-4 py-2 rounded-lg text-sm font-semibold transition-colors disabled:opacity-50 ${
                twoFAEnabled
                  ? 'bg-red-50 text-red-600 hover:bg-red-100'
                  : 'bg-amber-600 text-white hover:bg-amber-700'
              }`}>
              {twoFALoading ? 'Updating...' : twoFAEnabled ? 'Disable 2FA' : 'Enable 2FA'}
            </button>
          </div>

          {twoFASuccess && (
            <div className="flex items-center gap-2 bg-green-50 border border-green-200 text-green-700 text-sm px-4 py-3 rounded-lg mt-4">
              <Check size={15} />{twoFASuccess}
            </div>
          )}
          {twoFAError && (
            <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg mt-4">
              <AlertCircle size={15} />{twoFAError}
            </div>
          )}

          {twoFAEnabled && (
            <div className="mt-4 p-4 bg-amber-50 border border-amber-100 rounded-xl text-sm text-amber-700">
              <p className="font-medium mb-1">2FA is active</p>
              <p className="text-xs">
                Every time you log in, a 6-digit code will be sent to{' '}
                <span className="font-medium">{user?.email}</span>.
                You must enter this code to complete sign in.
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}