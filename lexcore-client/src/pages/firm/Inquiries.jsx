import { useState, useEffect } from 'react'
import { MessageSquare, UserCheck, ChevronRight } from 'lucide-react'
import api from '../../api/axios'
import Sidebar from '../../components/Sidebar'
import { useAuth } from '../../contexts/AuthContext'

const STATUS_COLORS = {
  New:       'text-blue-600 font-medium',
  Read:      'text-gray-600 font-medium',
  Responded: 'text-green-700 font-medium',
  Closed:    'text-gray-500 font-medium',
}

const STATUS_BADGE_COLORS = {
  New:       'bg-blue-50 text-blue-700',
  Read:      'bg-gray-100 text-gray-600',
  Responded: 'bg-green-50 text-green-700',
  Closed:    'bg-gray-100 text-gray-500',
}

function AssignModal({ inquiry, lawyers, onClose, onAssigned }) {
  const [lawyerId, setLawyerId]   = useState('')
  const [adminNotes, setAdminNotes] = useState('')
  const [loading, setLoading]     = useState(false)
  const [error, setError]         = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    try {
      await api.patch(`/public/inquiries/${inquiry.inquiryId}/assign`, {
        lawyerId,
        adminNotes
      })
      onAssigned()
      onClose()
    } catch (err) {
      setError(err.response?.data?.message ?? 'Failed to assign inquiry.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center z-50 px-0 sm:px-4">
      <div className="bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl w-full sm:max-w-md">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="text-lg font-bold text-gray-900">Assign Lawyer</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">&times;</button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <p className="text-xs text-gray-500 mb-1">Client</p>
            <p className="text-sm font-medium text-gray-900">{inquiry.clientName}</p>
            <p className="text-xs text-gray-400">{inquiry.subject}</p>
          </div>
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg">
              {error}
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Assign to Lawyer
            </label>
            <select
              value={lawyerId}
              onChange={e => setLawyerId(e.target.value)}
              required
              className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-400">
              <option value="">Select a lawyer...</option>
              {lawyers.map(l => (
                <option key={l.userId} value={l.userId}>{l.fullName}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Admin Notes <span className="text-gray-400 font-normal">(optional)</span>
            </label>
            <textarea
              value={adminNotes}
              onChange={e => setAdminNotes(e.target.value)}
              rows={2}
              placeholder="Any notes for the assigned lawyer..."
              className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 resize-none"
            />
          </div>
          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose}
              className="flex-1 border border-gray-200 text-gray-600 py-2.5 rounded-lg text-sm font-medium hover:bg-gray-50">
              Cancel
            </button>
            <button type="submit" disabled={loading}
              className="flex-1 bg-amber-600 text-white py-2.5 rounded-lg text-sm font-semibold hover:bg-amber-700 disabled:opacity-50">
              {loading ? 'Assigning...' : 'Assign Lawyer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function Inquiries() {
  const { user }  = useAuth()
  const [inquiries, setInquiries] = useState([])
  const [lawyers, setLawyers]     = useState([])
  const [loading, setLoading]     = useState(true)
  const [selected, setSelected]   = useState(null)

  useEffect(() => { fetchData() }, [])

  async function fetchData() {
    try {
      const [inqRes, usersRes] = await Promise.all([
        api.get('/public/inquiries'),
        api.get('/users')
      ])
      setInquiries(inqRes.data)
      setLawyers(usersRes.data.filter(u => u.role === 'Lawyer'))
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const newCount = inquiries.filter(i => i.status === 'New').length

  return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar active="Inquiries" />
      <main className="md:ml-64 pt-16 md:pt-0 p-4 sm:p-6 lg:p-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Client Inquiries</h1>
            <p className="text-gray-500 text-sm mt-1">
              {newCount > 0
                ? `${newCount} new inquiry${newCount !== 1 ? 'ies' : 'y'} waiting`
                : 'All inquiries reviewed'}
            </p>
          </div>
        </div>

        {/* Desktop table (hidden on mobile) */}
        <div className="hidden sm:block bg-white rounded-2xl border border-gray-100 overflow-hidden">
          <div className="grid grid-cols-12 gap-4 px-6 py-3 bg-gray-50 border-b border-gray-100 text-xs font-medium text-gray-500 uppercase tracking-wide">
            <div className="col-span-3">Client</div>
            <div className="col-span-4">Subject</div>
            <div className="col-span-2">Assigned To</div>
            <div className="col-span-1">Status</div>
            <div className="col-span-1">Date</div>
            <div className="col-span-1"></div>
          </div>

          {loading ? (
            <div className="p-8 space-y-4">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="animate-pulse flex gap-4">
                  <div className="bg-gray-100 rounded h-4 flex-1" />
                  <div className="bg-gray-100 rounded h-4 flex-1" />
                  <div className="bg-gray-100 rounded h-4 w-24" />
                </div>
              ))}
            </div>
          ) : inquiries.length === 0 ? (
            <div className="py-20 text-center text-gray-400">
              <MessageSquare size={48} className="mx-auto mb-3 opacity-20" />
              <p className="text-sm font-medium">No inquiries yet</p>
              <p className="text-xs mt-1">
                Client inquiries will appear here when submitted
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-50">
              {inquiries.map(inq => (
                <div key={inq.inquiryId}
                  className="grid grid-cols-12 gap-4 px-6 py-4 items-center hover:bg-gray-50">
                  <div className="col-span-3">
                    <p className="text-sm font-medium text-gray-900">{inq.clientName}</p>
                    <p className="text-xs text-gray-400">{inq.clientEmail}</p>
                  </div>
                  <div className="col-span-4">
                    <p className="text-sm text-gray-700 truncate">{inq.subject}</p>
                    <p className="text-xs text-gray-400 truncate mt-0.5">{inq.message}</p>
                  </div>
                  <div className="col-span-2">
                    {inq.assignedLawyerName ? (
                      <p className="text-xs text-amber-600 font-medium flex items-center gap-1">
                        <UserCheck size={12} />
                        {inq.assignedLawyerName}
                      </p>
                    ) : (
                      <p className="text-xs text-gray-400">Unassigned</p>
                    )}
                  </div>
                  <div className="col-span-1">
                    <span className={`text-xs px-2 py-1 rounded-full font-medium ${STATUS_BADGE_COLORS[inq.status] ?? 'bg-gray-100 text-gray-600'}`}>
                      {inq.status}
                    </span>
                  </div>
                  <div className="col-span-1">
                    <p className="text-xs text-gray-400">
                      {new Date(inq.createdAt).toLocaleDateString('en-PH', { month: 'short', day: 'numeric' })}
                    </p>
                  </div>
                  <div className="col-span-1 flex justify-end">
                    {user?.role === 'Admin' && (
                      <button
                        onClick={() => setSelected(inq)}
                        className="text-xs text-amber-600 hover:text-amber-700 font-medium whitespace-nowrap">
                        {inq.assignedLawyerName ? 'Reassign' : 'Assign'}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Mobile cards (hidden on desktop) */}
        <div className="sm:hidden space-y-3">
          {loading ? (
            [...Array(4)].map((_, i) => (
              <div key={i} className="animate-pulse bg-white rounded-2xl border border-gray-100 p-4 h-28" />
            ))
          ) : inquiries.length === 0 ? (
            <div className="bg-white rounded-2xl border border-gray-100 py-12 text-center text-gray-400">
              <MessageSquare size={36} className="mx-auto mb-2 opacity-20" />
              <p className="text-sm font-medium">No inquiries yet</p>
              <p className="text-xs mt-1">Client inquiries will appear here</p>
            </div>
          ) : (
            inquiries.map(inq => (
              <div key={inq.inquiryId}
                className="bg-white rounded-2xl border border-gray-100 p-4">
                {/* Header: Client name and status */}
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-900">{inq.clientName}</p>
                    <p className="text-xs text-gray-400 truncate">{inq.clientEmail}</p>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ml-2 flex-shrink-0 ${STATUS_BADGE_COLORS[inq.status] ?? 'bg-gray-100 text-gray-600'}`}>
                    {inq.status}
                  </span>
                </div>

                {/* Subject and message preview */}
                <div className="mb-3">
                  <p className="text-sm font-medium text-gray-800">{inq.subject}</p>
                  <p className="text-xs text-gray-400 line-clamp-2 mt-0.5">{inq.message}</p>
                </div>

                {/* Footer: Assigned lawyer and date */}
                <div className="flex items-center justify-between pt-2 border-t border-gray-50">
                  <div className="flex items-center gap-2">
                    {inq.assignedLawyerName ? (
                      <p className="text-xs text-amber-600 font-medium flex items-center gap-1">
                        <UserCheck size={12} />
                        {inq.assignedLawyerName}
                      </p>
                    ) : (
                      <p className="text-xs text-gray-400">Unassigned</p>
                    )}
                    <span className="text-xs text-gray-300">•</span>
                    <p className="text-xs text-gray-400">
                      {new Date(inq.createdAt).toLocaleDateString('en-PH', { month: 'short', day: 'numeric' })}
                    </p>
                  </div>
                  {user?.role === 'Admin' && (
                    <button
                      onClick={() => setSelected(inq)}
                      className="text-xs font-semibold text-amber-600 hover:text-amber-700 px-3 py-1.5 rounded-lg border border-amber-200 hover:bg-amber-50 transition-colors">
                      {inq.assignedLawyerName ? 'Reassign' : 'Assign'}
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </main>

      {selected && (
        <AssignModal
          inquiry={selected}
          lawyers={lawyers}
          onClose={() => setSelected(null)}
          onAssigned={fetchData}
        />
      )}
    </div>
  )
}