import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Scale, ArrowLeft, MessageSquare, LogOut, Search, Filter, User } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import api from '../../api/axios'

const STATUS_COLORS = {
  New:       { bg: 'bg-blue-50',   text: 'text-blue-600',   border: 'border-blue-200' },
  Read:      { bg: 'bg-gray-50',   text: 'text-gray-500',   border: 'border-gray-200' },
  Responded: { bg: 'bg-green-50',  text: 'text-green-600',  border: 'border-green-200' },
  Closed:    { bg: 'bg-gray-50',   text: 'text-gray-400',   border: 'border-gray-200' },
}

export default function MyInquiries() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [inquiries, setInquiries]       = useState([])
  const [casePayments, setCasePayments] = useState([])
  const [loading, setLoading]           = useState(true)
  const [search, setSearch]             = useState('')
  const [statusFilter, setStatusFilter] = useState('All')

  useEffect(() => {
    async function fetchData() {
      try {
        const [inqRes, payRes] = await Promise.all([
          api.get('/public/my-inquiries'),
          api.get('/casepayments/my-payments')
        ])
        setInquiries(inqRes.data)
        setCasePayments(payRes.data)
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  useEffect(() => {
    const hasPending = casePayments.some(p => p.status === 'Pending')
    if (!hasPending) return
    const interval = setInterval(async () => {
      try {
        const { data } = await api.get('/casepayments/my-payments')
        setCasePayments(data)
        if (!data.some(p => p.status === 'Pending')) {
          clearInterval(interval)
          const inqRes = await api.get('/public/my-inquiries')
          setInquiries(inqRes.data)
        }
      } catch { }
    }, 5000)
    return () => clearInterval(interval)
  }, [casePayments])

  const filtered = inquiries.filter(inq => {
    const matchSearch = inq.subject.toLowerCase().includes(search.toLowerCase()) ||
      inq.firmName.toLowerCase().includes(search.toLowerCase())
    const matchStatus = statusFilter === 'All' || inq.status === statusFilter
    return matchSearch && matchStatus
  })

  return (
    <div className="min-h-screen" style={{ background: '#f8f7f4' }}>
      {/* Navbar */}
      <nav style={{ background: '#1a1a2e' }}>
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Scale style={{ color: '#D4A017' }} size={22} />
            <span className="text-lg font-bold">
              <span className="text-gray-400">Lex</span>
              <span style={{ color: '#D4A017' }}>Core</span>
            </span>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg"
              style={{ background: 'rgba(255,255,255,0.07)' }}>
              <User size={14} style={{ color: '#D4A017' }} />
              <span className="text-sm text-gray-300">{user?.fullName?.split(' ')[0]}</span>
            </div>
            <button onClick={logout}
              className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg transition-colors"
              style={{ color: 'rgba(255,255,255,0.4)', background: 'rgba(255,255,255,0.05)' }}
              onMouseEnter={e => { e.currentTarget.style.color = '#fca5a5'; e.currentTarget.style.background = 'rgba(239,68,68,0.1)' }}
              onMouseLeave={e => { e.currentTarget.style.color = 'rgba(255,255,255,0.4)'; e.currentTarget.style.background = 'rgba(255,255,255,0.05)' }}>
              <LogOut size={14} />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </div>
      </nav>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        <button onClick={() => navigate('/client/dashboard')}
          className="flex items-center gap-1 text-sm text-gray-400 hover:text-gray-600 mb-6 transition-colors">
          <ArrowLeft size={16} />
          Back to Dashboard
        </button>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest mb-0.5"
              style={{ color: '#D4A017' }}>My Cases</p>
            <h1 className="text-2xl font-bold text-gray-900">My Inquiries</h1>
          </div>
          <button onClick={() => navigate('/firms')}
            className="text-sm font-semibold px-4 py-2 rounded-xl text-white self-start sm:self-auto"
            style={{ background: '#D4A017' }}>
            + New Inquiry
          </button>
        </div>

        {/* Search + filter */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input type="text" value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search by subject or firm..."
              className="w-full pl-9 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-400" />
          </div>
          <div className="flex items-center gap-2">
            <Filter size={15} className="text-gray-400 flex-shrink-0" />
            <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
              className="flex-1 sm:flex-none bg-white border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400">
              {['All', 'New', 'Read', 'Responded', 'Closed'].map(s => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>

        {/* List */}
        {loading ? (
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="animate-pulse bg-white rounded-2xl border border-gray-100 p-5 h-28" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-100 py-16 text-center text-gray-400">
            <MessageSquare size={40} className="mx-auto mb-3 opacity-20" />
            <p className="text-sm font-medium">
              {search || statusFilter !== 'All' ? 'No inquiries match your filter' : 'No inquiries yet'}
            </p>
            {!search && statusFilter === 'All' && (
              <button onClick={() => navigate('/firms')}
                className="mt-3 text-xs font-semibold"
                style={{ color: '#D4A017' }}>
                Browse law firms →
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map(inq => {
              const s = STATUS_COLORS[inq.status] ?? STATUS_COLORS.Read
              const casePayment = casePayments.find(p =>
                p.inquirySubject === inq.subject && p.status !== 'Paid')

              return (
                <div key={inq.inquiryId}
                  className="bg-white rounded-2xl border border-gray-100 p-4 sm:p-5 hover:border-amber-200 hover:shadow-sm transition-all">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <p className="text-sm font-semibold text-gray-900 truncate">{inq.subject}</p>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium border ${s.bg} ${s.text} ${s.border}`}>
                          {inq.status}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 mb-2">
                        {inq.firmName} · {new Date(inq.createdAt).toLocaleDateString('en-PH', {
                          year: 'numeric', month: 'short', day: 'numeric'
                        })}
                      </p>
                      <p className="text-xs text-gray-500 line-clamp-2 leading-relaxed">
                        {inq.message}
                      </p>
                      {inq.assignedLawyer && (
                        <div className="flex items-center gap-1.5 mt-2">
                          <div className="w-5 h-5 rounded-full flex items-center justify-center"
                            style={{ background: '#fffbeb' }}>
                            <User size={11} style={{ color: '#D4A017' }} />
                          </div>
                          <p className="text-xs font-medium" style={{ color: '#D4A017' }}>
                            {inq.assignedLawyer}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Payment block */}
                  {casePayment && (
                    <div className="mt-4 p-3 sm:p-4 rounded-xl"
                      style={{ background: '#fffbeb', border: '1px solid #fde68a' }}>
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                          <p className="text-sm font-bold text-amber-800">
                            Payment Required — ₱{casePayment.amountInPesos.toLocaleString()}
                          </p>
                          <p className="text-xs text-amber-700 mt-0.5">
                            Complete payment to proceed with your assigned lawyer.
                          </p>
                        </div>
                        <button onClick={() => window.open(casePayment.paymentLinkUrl, '_blank')}
                          className="flex-shrink-0 px-4 py-2 rounded-lg text-white text-xs font-bold"
                          style={{ background: '#D4A017' }}>
                          Pay Now
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}