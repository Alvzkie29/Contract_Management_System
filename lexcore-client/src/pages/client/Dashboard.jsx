import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Scale, Search, MessageSquare, LogOut, ChevronRight, Clock, CheckCircle, User } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import api from '../../api/axios'

const STATUS_COLORS = {
  New:       { bg: 'bg-blue-50',   text: 'text-blue-600',  dot: 'bg-blue-400' },
  Read:      { bg: 'bg-gray-50',   text: 'text-gray-500',  dot: 'bg-gray-400' },
  Responded: { bg: 'bg-green-50',  text: 'text-green-600', dot: 'bg-green-400' },
  Closed:    { bg: 'bg-gray-50',   text: 'text-gray-400',  dot: 'bg-gray-300' },
}

export default function ClientDashboard() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [inquiries, setInquiries] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/public/my-inquiries')
      .then(r => setInquiries(r.data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const recent = inquiries.slice(0, 3)
  const openCount = inquiries.filter(i => i.status === 'New' || i.status === 'Read').length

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

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        {/* Header */}
        <div className="mb-8">
          <p className="text-xs font-semibold uppercase tracking-widest mb-1"
            style={{ color: '#D4A017' }}>Client Portal</p>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
            Welcome back, {user?.fullName?.split(' ')[0]}
          </h1>
          <p className="text-gray-500 text-sm mt-1">
            {openCount > 0
              ? `You have ${openCount} open inquiry${openCount !== 1 ? 's' : ''} awaiting response`
              : 'Everything is up to date'}
          </p>
        </div>

        {/* Stat strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-8">
          {[
            { label: 'Total Inquiries', value: inquiries.length, color: '#1a1a2e' },
            { label: 'Open',            value: openCount,        color: '#D4A017' },
            { label: 'Responded',       value: inquiries.filter(i => i.status === 'Responded').length, color: '#16a34a' },
          ].map(stat => (
            <div key={stat.label} className="bg-white rounded-2xl p-4 sm:p-5 border border-gray-100">
              <p className="text-2xl sm:text-3xl font-bold" style={{ color: stat.color }}>{stat.value}</p>
              <p className="text-xs text-gray-500 mt-0.5">{stat.label}</p>
            </div>
          ))}
        </div>

        {/* Quick actions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
          <button onClick={() => navigate('/firms')}
            className="group bg-white border border-gray-100 rounded-2xl p-5 sm:p-6 text-left hover:border-amber-300 hover:shadow-md transition-all flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0"
              style={{ background: '#fffbeb' }}>
              <Search style={{ color: '#D4A017' }} size={20} />
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="text-base font-semibold text-gray-900">Find a Law Firm</h2>
              <p className="text-xs text-gray-500 mt-0.5">Browse firms by specialization</p>
            </div>
            <ChevronRight size={18} className="text-gray-300 group-hover:text-amber-400 transition-colors flex-shrink-0" />
          </button>

          <button onClick={() => navigate('/client/inquiries')}
            className="group bg-white border border-gray-100 rounded-2xl p-5 sm:p-6 text-left hover:border-amber-300 hover:shadow-md transition-all flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0"
              style={{ background: '#fffbeb' }}>
              <MessageSquare style={{ color: '#D4A017' }} size={20} />
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="text-base font-semibold text-gray-900">My Inquiries</h2>
              <p className="text-xs text-gray-500 mt-0.5">Track your submitted cases</p>
            </div>
            <ChevronRight size={18} className="text-gray-300 group-hover:text-amber-400 transition-colors flex-shrink-0" />
          </button>
        </div>

        {/* Recent inquiries */}
        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
          <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-gray-50">
            <h3 className="font-semibold text-gray-900 text-sm">Recent Inquiries</h3>
            {inquiries.length > 3 && (
              <button onClick={() => navigate('/client/inquiries')}
                className="text-xs font-semibold"
                style={{ color: '#D4A017' }}>
                View all →
              </button>
            )}
          </div>

          {loading ? (
            <div className="p-6 space-y-3">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="animate-pulse flex gap-3">
                  <div className="bg-gray-100 rounded-full w-8 h-8 flex-shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="bg-gray-100 rounded h-3 w-3/4" />
                    <div className="bg-gray-100 rounded h-3 w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          ) : recent.length === 0 ? (
            <div className="py-12 text-center text-gray-400">
              <MessageSquare size={36} className="mx-auto mb-2 opacity-20" />
              <p className="text-sm">No inquiries yet</p>
              <button onClick={() => navigate('/firms')}
                className="mt-3 text-xs font-semibold"
                style={{ color: '#D4A017' }}>
                Browse law firms →
              </button>
            </div>
          ) : (
            <div className="divide-y divide-gray-50">
              {recent.map(inq => {
                const s = STATUS_COLORS[inq.status] ?? STATUS_COLORS.Read
                return (
                  <div key={inq.inquiryId}
                    className="flex items-start gap-3 sm:gap-4 px-5 sm:px-6 py-4">
                    <div className={`w-2 h-2 rounded-full mt-2 flex-shrink-0 ${s.dot}`} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{inq.subject}</p>
                      <p className="text-xs text-gray-400 mt-0.5 truncate">{inq.firmName}</p>
                    </div>
                    <div className="flex-shrink-0 text-right">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${s.bg} ${s.text}`}>
                        {inq.status}
                      </span>
                      <p className="text-xs text-gray-400 mt-1">
                        {new Date(inq.createdAt).toLocaleDateString('en-PH', { month: 'short', day: 'numeric' })}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}