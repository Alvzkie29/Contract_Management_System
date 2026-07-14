import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Scale, MapPin, Phone, Mail, ArrowLeft, Send, AlertCircle, CheckCircle, Users } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import api from '../../api/axios'
import PublicNavbar from '../../components/PublicNavbar'

export default function FirmProfile() {
  const { slug }   = useParams()
  const navigate   = useNavigate()
  const { user }   = useAuth()

  const [firm, setFirm]             = useState(null)
  const [loading, setLoading]       = useState(true)
  const [form, setForm]             = useState({ subject: '', message: '' })
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess]       = useState(false)
  const [error, setError]           = useState('')
  const [showForm, setShowForm]     = useState(false)

  useEffect(() => {
    async function fetchFirm() {
      try {
        const { data } = await api.get(`/public/firms/${slug}`)
        setFirm(data)
      } catch {
        setError('Law firm not found.')
      } finally {
        setLoading(false)
      }
    }
    fetchFirm()
  }, [slug])

  async function handleSubmitInquiry(e) {
    e.preventDefault()
    if (!user || user.role !== 'Client') { navigate('/client/login'); return }
    setSubmitting(true)
    setError('')
    try {
      await api.post(`/public/firms/${slug}/inquiries`, form)
      setSuccess(true)
      setForm({ subject: '', message: '' })
    } catch (err) {
      setError(err.response?.data?.message ?? 'Failed to submit inquiry.')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: '#f8f7f4' }}>
      <div className="animate-spin w-8 h-8 border-4 border-amber-600 border-t-transparent rounded-full" />
    </div>
  )

  return (
    <div className="min-h-screen" style={{ background: '#f8f7f4' }}>
      <PublicNavbar />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        <button onClick={() => navigate('/firms')}
          className="flex items-center gap-1 text-sm text-gray-400 hover:text-gray-600 mb-6 transition-colors">
          <ArrowLeft size={16} />
          Back to directory
        </button>

        {error && !firm && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-xl">
            {error}
          </div>
        )}

        {firm && (
          <>
            {/* Cover + firm header */}
            <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden mb-4">
              {firm.coverPhotoUrl ? (
                <div className="h-36 sm:h-48 overflow-hidden">
                  <img src={firm.coverPhotoUrl} alt={`${firm.name} cover`}
                    className="w-full h-full object-cover" />
                </div>
              ) : (
                <div className="h-24 sm:h-32"
                  style={{ background: 'linear-gradient(135deg, #1a1a2e 0%, #2d2d4e 100%)' }} />
              )}

              <div className="px-4 sm:px-6 pb-5">
                <div className="flex items-end gap-4 -mt-8 sm:-mt-10 mb-4">
                  <div className={`w-16 h-16 sm:w-20 sm:h-20 rounded-2xl flex items-center justify-center flex-shrink-0 overflow-hidden border-4 border-white shadow-lg ${firm.logoUrl ? '' : 'bg-amber-50'}`}>
                    {firm.logoUrl
                      ? <img src={firm.logoUrl} alt={firm.name} className="w-full h-full object-cover" />
                      : <Scale className="text-amber-600" size={28} />}
                  </div>
                  <div className="pb-1 flex-1 min-w-0">
                    <h1 className="text-lg sm:text-2xl font-bold text-gray-900 truncate">{firm.name}</h1>
                    <div className="flex items-center gap-1 text-xs text-gray-400 mt-0.5">
                      <Users size={11} />
                      {firm.lawyerCount} lawyer{firm.lawyerCount !== 1 ? 's' : ''} available
                    </div>
                  </div>
                </div>

                {/* Specializations */}
                <div className="flex flex-wrap gap-2 mb-4">
                  {firm.specializations?.map(s => (
                    <span key={s.specializationId}
                      className="text-xs bg-amber-50 text-amber-700 px-2.5 py-1 rounded-full font-medium border border-amber-100">
                      {s.name}
                    </span>
                  ))}
                </div>

                {/* Contact */}
                <div className="flex flex-col sm:flex-row gap-2 sm:gap-4 text-xs text-gray-500">
                  {firm.address && (
                    <span className="flex items-center gap-1"><MapPin size={12} />{firm.address}</span>
                  )}
                  {firm.contactPhone && (
                    <span className="flex items-center gap-1"><Phone size={12} />{firm.contactPhone}</span>
                  )}
                  <span className="flex items-center gap-1"><Mail size={12} />{firm.contactEmail}</span>
                </div>
              </div>
            </div>

            {/* Areas of practice */}
            {firm.specializations?.length > 0 && (
              <div className="bg-white rounded-2xl border border-gray-100 p-4 sm:p-6 mb-4">
                <h2 className="font-semibold text-gray-900 mb-3 text-sm">Areas of Practice</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3">
                  {firm.specializations.map(s => (
                    <div key={s.specializationId} className="p-3 bg-gray-50 rounded-xl">
                      <p className="text-sm font-medium text-gray-900">{s.name}</p>
                      {s.description && (
                        <p className="text-xs text-gray-500 mt-0.5">{s.description}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Inquiry section */}
            <div className="bg-white rounded-2xl border border-gray-100 p-4 sm:p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="font-semibold text-gray-900">Send an Inquiry</h2>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {user?.role === 'Client'
                      ? 'Describe your legal concern and we\'ll connect you with this firm'
                      : 'Sign in as a client to send an inquiry to this firm'}
                  </p>
                </div>
              </div>

              {success ? (
                <div className="text-center py-8">
                  <div className="w-14 h-14 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-3">
                    <CheckCircle className="text-green-500" size={28} />
                  </div>
                  <p className="font-semibold text-gray-900">Inquiry Sent!</p>
                  <p className="text-xs text-gray-400 mt-1 max-w-xs mx-auto">
                    The firm will review your inquiry and get back to you soon.
                  </p>
                  <button onClick={() => navigate('/client/inquiries')}
                    className="mt-4 text-xs font-semibold px-4 py-2 rounded-xl text-white"
                    style={{ background: '#D4A017' }}>
                    View my inquiries
                  </button>
                </div>
              ) : user?.role === 'Client' ? (
                <form onSubmit={handleSubmitInquiry} className="space-y-3">
                  {error && (
                    <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 text-xs px-3 py-2.5 rounded-xl">
                      <AlertCircle size={13} />{error}
                    </div>
                  )}
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1.5">Subject</label>
                    <input value={form.subject} onChange={e => setForm({...form, subject: e.target.value})}
                      required placeholder="e.g. Employment contract dispute"
                      className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-400" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1.5">Message</label>
                    <textarea value={form.message} onChange={e => setForm({...form, message: e.target.value})}
                      required rows={4} placeholder="Describe your situation in detail..."
                      className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 resize-none" />
                  </div>
                  <button type="submit" disabled={submitting}
                    className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-semibold text-white disabled:opacity-50 transition-opacity"
                    style={{ background: '#D4A017' }}>
                    <Send size={15} />
                    {submitting ? 'Sending...' : 'Send Inquiry'}
                  </button>
                </form>
              ) : (
                <div className="space-y-2">
                  <button onClick={() => navigate('/client/login')}
                    className="w-full py-3 rounded-xl text-sm font-semibold text-white"
                    style={{ background: '#D4A017' }}>
                    Sign in to Send Inquiry
                  </button>
                  <button onClick={() => navigate('/client/register')}
                    className="w-full py-3 rounded-xl text-sm font-medium border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors">
                    Create Free Account
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}