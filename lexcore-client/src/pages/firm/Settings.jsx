import { useState, useEffect, useRef } from 'react'
import { Camera, Upload, Check, AlertCircle, CreditCard, AlertTriangle } from 'lucide-react'
import api from '../../api/axios'
import Sidebar from '../../components/Sidebar'

function ImageUploadCard({ title, description, currentUrl, onUpload, aspect }) {
  const inputRef  = useRef(null)
  const [preview, setPreview]   = useState(currentUrl)
  const [loading, setLoading]   = useState(false)
  const [success, setSuccess]   = useState(false)
  const [error, setError]       = useState('')

  useEffect(() => { setPreview(currentUrl) }, [currentUrl])

  async function handleFile(e) {
    const file = e.target.files?.[0]
    if (!file) return

    setPreview(URL.createObjectURL(file))
    setLoading(true)
    setError('')
    setSuccess(false)

    try {
      await onUpload(file)
      setSuccess(true)
      setTimeout(() => setSuccess(false), 3000)
    } catch (err) {
      setError(err.response?.data?.message ?? 'Upload failed.')
      setPreview(currentUrl)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-4 sm:p-6">
      <h3 className="font-semibold text-gray-900 mb-1 text-sm sm:text-base">{title}</h3>
      <p className="text-xs text-gray-400 mb-4">{description}</p>

      <div
        onClick={() => inputRef.current?.click()}
        className={`relative cursor-pointer overflow-hidden rounded-xl border-2 border-dashed border-gray-200
          hover:border-amber-400 transition-colors group
          ${aspect === 'cover' ? 'h-32 sm:h-40 w-full' : 'h-28 w-28 sm:h-32 sm:w-32'}`}>
        {preview ? (
          <img
            src={preview}
            alt={title}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-gray-400 bg-gray-50">
            <Camera size={20} className="mb-1" />
            <p className="text-xs">Click to upload</p>
          </div>
        )}
        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
          <Upload size={20} className="text-white" />
        </div>
        {loading && (
          <div className="absolute inset-0 bg-white/80 flex items-center justify-center">
            <div className="animate-spin w-6 h-6 border-2 border-amber-600 border-t-transparent rounded-full" />
          </div>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        onChange={handleFile}
        className="hidden"
      />

      <div className="mt-3 space-y-1">
        {success && (
          <div className="flex items-center gap-1 text-green-600 text-xs">
            <Check size={13} />
            Uploaded successfully
          </div>
        )}
        {error && (
          <div className="flex items-center gap-1 text-red-500 text-xs">
            <AlertCircle size={13} />
            {error}
          </div>
        )}
        <button
          onClick={() => inputRef.current?.click()}
          className="text-xs text-amber-600 hover:text-amber-700 font-medium">
          {preview ? 'Change image' : 'Upload image'}
        </button>
      </div>
    </div>
  )
}

export default function Settings() {
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [subStatus, setSubStatus]   = useState(null)
  const [subLoading, setSubLoading] = useState(false)
  const [payUrl, setPayUrl]         = useState('')
  const [paymentId, setPaymentId]   = useState('')
  const [payStep, setPayStep]       = useState('plans')
  const [selectedPlan, setSelectedPlan] = useState('')

  const plans = [
    { name: 'Basic',      price: '₱999',   features: ['Up to 5 users', '50 contracts/month', 'Email alerts', 'PDF export'] },
    { name: 'Pro',        price: '₱2,499', features: ['Up to 20 users', 'Unlimited contracts', 'Priority support', 'All features'] },
    { name: 'Enterprise', price: '₱4,999', features: ['Unlimited users', 'Unlimited contracts', 'Dedicated support', 'Custom branding'] },
  ]

  useEffect(() => {
    if (payStep !== 'paying' || !profile) return

    const interval = setInterval(async () => {
      try {
        const { data } = await api.get(`/subscription/status/${profile.tenantId}`)
        if (data.subscriptionStatus === 'Active' &&
            data.subscriptionPlan === selectedPlan) {
          setSubStatus(data)
          setPayStep('done')
          clearInterval(interval)
        }
      } catch { }
    }, 5000)

    return () => clearInterval(interval)
  }, [payStep, profile, selectedPlan])

  async function handleSubscribe(plan) {
    setSubLoading(true)
    try {
      const { data } = await api.post('/subscription/pay', {
        tenantId: profile.tenantId,
        plan
      })
      setPaymentId(data.paymentId)
      setSelectedPlan(plan)
      setPayUrl(data.checkoutUrl)
      setPayStep('paying')
      window.open(data.checkoutUrl, '_blank')
    } catch (err) {
      alert(err.response?.data?.message ?? 'Failed to create payment.')
    } finally {
      setSubLoading(false)
    }
  }

  async function handleVerifySubscription() {
    setSubLoading(true)
    try {
      const { data } = await api.post('/subscription/verify', { paymentId })
      setSubStatus(prev => ({
        ...prev,
        subscriptionPlan:        data.plan,
        subscriptionStatus:      'Active',
        subscriptionValidUntil:  data.validUntil
      }))
      setPayStep('done')
    } catch (err) {
      alert(err.response?.data?.message ?? 'Payment not confirmed yet.')
    } finally {
      setSubLoading(false)
    }
  }

  useEffect(() => {
    async function fetchProfile() {
      try {
        const { data } = await api.get('/tenant/profile')
        setProfile(data)
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }
    fetchProfile()
  }, [])

  useEffect(() => {
    if (!profile) return
    api.get(`/subscription/status/${profile.tenantId}`)
      .then(r => setSubStatus(r.data))
      .catch(console.error)
  }, [profile])

  async function uploadLogo(file) {
    const formData = new FormData()
    formData.append('file', file)
    const { data } = await api.post('/tenant/upload-logo', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
    setProfile(prev => ({ ...prev, logoUrl: data.logoUrl }))
  }

  async function uploadCover(file) {
    const formData = new FormData()
    formData.append('file', file)
    const { data } = await api.post('/tenant/upload-cover', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
    setProfile(prev => ({ ...prev, coverPhotoUrl: data.coverPhotoUrl }))
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar active="Settings" />
      <main className="md:ml-64 pt-16 md:pt-0 p-4 sm:p-6 lg:p-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Firm Settings</h1>
          <p className="text-gray-500 text-sm mt-1">
            Customize how your firm appears to the public
          </p>
        </div>

        {/* Image upload cards - responsive grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
            {[...Array(2)].map((_, i) => (
              <div key={i} className="animate-pulse bg-white rounded-2xl border border-gray-100 p-6 h-48" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
            <ImageUploadCard
              title="Firm Logo"
              description="Square image recommended. Shown on directory cards and firm profile."
              currentUrl={profile?.logoUrl}
              onUpload={uploadLogo}
              aspect="logo"
            />
            <ImageUploadCard
              title="Cover Photo"
              description="Wide banner image. Shown at the top of your firm profile page."
              currentUrl={profile?.coverPhotoUrl}
              onUpload={uploadCover}
              aspect="cover"
            />
          </div>
        )}

        {/* Firm info summary */}
        {profile && (
          <div className="mt-6 bg-white rounded-2xl border border-gray-100 p-4 sm:p-6">
            <h3 className="font-semibold text-gray-900 mb-4 text-sm sm:text-base">Firm Information</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              {[
                { label: 'Firm Name',    value: profile.name },
                { label: 'Slug',         value: `/${profile.slug}` },
                { label: 'Email',        value: profile.contactEmail },
                { label: 'Phone',        value: profile.contactPhone },
                { label: 'Address',      value: profile.address },
                { label: 'Plan',         value: profile.subscriptionPlan },
              ].map(item => (
                <div key={item.label}>
                  <p className="text-xs text-gray-400 uppercase tracking-wide mb-0.5">{item.label}</p>
                  <p className="text-gray-900 font-medium text-sm sm:text-base">{item.value || '—'}</p>
                </div>
              ))}
            </div>
            <div className="mt-4">
              <p className="text-xs text-gray-400 uppercase tracking-wide mb-2">Specializations</p>
              <div className="flex flex-wrap gap-2">
                {profile.specializations?.map(s => (
                  <span key={s.specializationId}
                    className="text-xs bg-amber-50 text-amber-700 px-2.5 py-1 rounded-full font-medium">
                    {s.name}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Subscription Section */}
        <div className="mt-6 bg-white rounded-2xl border border-gray-100 p-4 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 gap-3">
            <div>
              <h2 className="font-semibold text-gray-900 text-sm sm:text-base">Subscription</h2>
              <p className="text-xs text-gray-400 mt-0.5">
                Manage your firm's LexCore subscription plan
              </p>
            </div>
            {subStatus?.subscriptionStatus === 'Active' && (
              <div className="flex items-center gap-1.5 text-xs font-semibold text-green-600 bg-green-50 px-3 py-1.5 rounded-full w-fit">
                <Check size={12} />
                Active — {subStatus.subscriptionPlan}
              </div>
            )}
            {subStatus?.subscriptionStatus === 'Trial' && (
              <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-600 bg-amber-50 px-3 py-1.5 rounded-full w-fit">
                <AlertTriangle size={12} />
                Trial
              </div>
            )}
          </div>

          {subStatus?.subscriptionValidUntil && (
            <p className="text-xs text-gray-500 mb-4">
              Valid until:{' '}
              <span className="font-medium">
                {new Date(subStatus.subscriptionValidUntil).toLocaleDateString('en-PH', {
                  year: 'numeric', month: 'long', day: 'numeric'
                })}
              </span>
            </p>
          )}

          {payStep === 'done' && (
            <div className="text-center py-6">
              <Check className="mx-auto mb-2 text-green-500" size={36} />
              <p className="font-semibold text-gray-900">Subscription Activated!</p>
              <p className="text-xs text-gray-400 mt-1">
                Your {selectedPlan} plan is now active.
              </p>
            </div>
          )}

          {payStep === 'paying' && (
            <div className="text-center py-4 space-y-4">
              <div className="animate-spin w-8 h-8 border-4 rounded-full mx-auto"
                style={{ borderColor: '#D4A017', borderTopColor: 'transparent' }} />
              <div>
                <p className="text-sm font-semibold text-gray-900">
                  Waiting for payment confirmation...
                </p>
                <p className="text-xs text-gray-400 mt-1">
                  Complete the payment in the PayMongo tab. This will update automatically.
                </p>
              </div>
              <button onClick={() => setPayStep('plans')}
                className="text-xs text-gray-400 hover:text-gray-600">
                ← Choose different plan
              </button>
            </div>
          )}

          {payStep === 'plans' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {plans.map(plan => {
                const isCurrent = subStatus?.subscriptionPlan === plan.name
                  && subStatus?.subscriptionStatus === 'Active'
                return (
                  <div key={plan.name}
                    className={`rounded-xl border-2 p-4 transition-all
                      ${isCurrent ? 'border-amber-400 bg-amber-50' : 'border-gray-100 hover:border-amber-200'}`}>
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-bold text-gray-900 text-sm sm:text-base">{plan.name}</h3>
                      {isCurrent && (
                        <span className="text-xs font-semibold text-amber-600">Current</span>
                      )}
                    </div>
                    <p className="text-lg sm:text-xl font-bold mb-3" style={{ color: '#D4A017' }}>
                      {plan.price}
                      <span className="text-xs font-normal text-gray-400">/mo</span>
                    </p>
                    <ul className="space-y-1 mb-4">
                      {plan.features.map(f => (
                        <li key={f} className="flex items-center gap-1.5 text-xs text-gray-600">
                          <Check size={11} className="text-green-500 flex-shrink-0" />
                          <span className="break-words">{f}</span>
                        </li>
                      ))}
                    </ul>
                    <button
                      onClick={() => handleSubscribe(plan.name)}
                      disabled={subLoading || isCurrent}
                      className="w-full py-2 rounded-lg text-xs font-bold text-white disabled:opacity-40 transition-opacity hover:opacity-90"
                      style={{ background: isCurrent ? '#9ca3af' : '#D4A017' }}>
                      {isCurrent ? 'Current Plan' : subLoading ? 'Processing...' : 'Subscribe'}
                    </button>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}