import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  CheckCircle, XCircle, Clock, AlertTriangle,
  ChevronRight, FileText, Send, TrendingUp
} from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import api from '../../api/axios'
import Sidebar from '../../components/Sidebar'

const STATUS_COLORS = {
  Pending:          'bg-yellow-100 text-yellow-700',
  LawyerApproved:   'bg-indigo-100 text-indigo-600',
  RequestedChanges: 'bg-orange-100 text-orange-600',
  Approved:         'bg-green-100 text-green-700',
  Rejected:         'bg-red-100 text-red-600',
  Recalled:         'bg-gray-100 text-gray-500',
}

const STATUS_BADGE_COLORS = {
  Approved:      'bg-green-100 text-green-700',
  Submitted:     'bg-blue-100 text-blue-600',
  UnderReview:   'bg-yellow-100 text-yellow-700',
  LawyerApproved:'bg-indigo-100 text-indigo-600',
  Rejected:      'bg-red-100 text-red-600',
  Draft:         'bg-gray-100 text-gray-600',
  Pending:       'bg-yellow-100 text-yellow-700',
}

// ── Decide Modal (Lawyer + Admin only) ────────────────────
function DecideModal({ approval, onClose, onDecided }) {
  const { user }  = useAuth()
  const isLawyer  = user?.role === 'Lawyer'
  const [contractContent, setContractContent] = useState(null)
  const [showContent, setShowContent]         = useState(false)
  const [contentLoading, setContentLoading]   = useState(false)

  async function loadContent() {
    if (contractContent) { setShowContent(!showContent); return }
    setContentLoading(true)
    try {
      const { data } = await api.get(`/contracts/${approval.contractId}`)
      setContractContent(data)
      setShowContent(true)
    } catch { } finally {
      setContentLoading(false)
    }
  }

  const decisions = isLawyer
    ? [
        { value: 'ForwardToAdmin', label: 'Forward to Admin', bg: '#16a34a' },
        { value: 'RequestChanges', label: 'Request Changes',  bg: '#f97316' },
      ]
    : [
        { value: 'Approved', label: 'Approve', bg: '#16a34a' },
        { value: 'Rejected', label: 'Reject',  bg: '#dc2626' },
      ]

  const [decision, setDecision] = useState(decisions[0].value)
  const [comments, setComments] = useState('')
  const [loading, setLoading]   = useState(false)
  const [error, setError]       = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    try {
      const endpoint = isLawyer
        ? `/approvals/${approval.approvalId}/lawyer-decide`
        : `/approvals/${approval.approvalId}/admin-decide`
      await api.patch(endpoint, { decision, comments })
      onDecided()
      onClose()
    } catch (err) {
      setError(err.response?.data?.message ?? 'Failed to submit decision.')
    } finally {
      setLoading(false)
    }
  }

  const currentDecision = decisions.find(d => d.value === decision)

  return (
    <div className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center z-50 px-0 sm:px-4">
      <div className="bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl w-full sm:max-w-md">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="text-lg font-bold text-gray-900">
            {isLawyer ? 'Lawyer Review Decision' : 'Final Approval Decision'}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">&times;</button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-500 mb-1">Contract</p>
                <p className="font-semibold text-gray-900">{approval.contractTitle}</p>
              </div>
              <button type="button" onClick={loadContent}
                className="text-xs font-medium px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50">
                {contentLoading ? 'Loading...' : showContent ? 'Hide Content' : 'View Content'}
              </button>
            </div>
            {showContent && contractContent && (
              <div className="mt-3 bg-gray-50 rounded-xl p-4 max-h-48 overflow-y-auto">
                {contractContent.content ? (
                  <pre className="text-xs text-gray-700 whitespace-pre-wrap font-sans leading-relaxed">
                    {contractContent.content}
                  </pre>
                ) : (
                  <p className="text-xs text-gray-400 text-center py-4">No content added to this contract.</p>
                )}
              </div>
            )}
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
              Decision
            </label>
            <div className="grid grid-cols-2 gap-3">
              {decisions.map(d => (
                <button key={d.value} type="button" onClick={() => setDecision(d.value)}
                  className="py-3 rounded-xl border-2 text-sm font-semibold transition-all"
                  style={{
                    borderColor: decision === d.value ? d.bg : '#e5e7eb',
                    background:  decision === d.value ? `${d.bg}18` : 'white',
                    color:       decision === d.value ? d.bg : '#9ca3af'
                  }}>
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
              {decision === 'RequestChanges' || decision === 'Rejected'
                ? 'Notes (required)'
                : 'Comments (optional)'}
            </label>
            <textarea value={comments} onChange={e => setComments(e.target.value)}
              required={decision === 'RequestChanges' || decision === 'Rejected'}
              rows={3}
              placeholder={
                decision === 'RequestChanges' ? 'Describe what changes are needed...'
                : decision === 'Rejected'     ? 'Reason for rejection...'
                : 'Optional feedback...'
              }
              className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 resize-none"
            />
          </div>

          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose}
              className="flex-1 border border-gray-200 text-gray-600 py-2.5 rounded-xl text-sm font-medium hover:bg-gray-50">
              Cancel
            </button>
            <button type="submit" disabled={loading}
              className="flex-1 py-2.5 rounded-xl text-sm font-bold text-white disabled:opacity-50"
              style={{ background: currentDecision?.bg }}>
              {loading ? 'Submitting...' : `Confirm ${currentDecision?.label}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── Staff View ────────────────────────────────────────────
function StaffApprovalsView() {
  const navigate = useNavigate()
  const [contracts, setContracts] = useState([])
  const [loading, setLoading]     = useState(true)
  const [activeTab, setActiveTab] = useState('all')

  useEffect(() => {
    async function fetchData() {
      try {
        const { data } = await api.get('/approvals/my-submissions')
        setContracts(data)
      } catch (err) {
        console.error('Error:', err.response?.status, err.response?.data)
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  const approved          = contracts.filter(c => c.contractStatus === 'Approved')
  const pending           = contracts.filter(c => ['Submitted', 'UnderReview', 'LawyerApproved'].includes(c.contractStatus))
  const needsChanges      = contracts.filter(c => c.contractStatus === 'Rejected' && c.latestFeedback)
  const rejected          = contracts.filter(c => c.contractStatus === 'Rejected' && !c.latestFeedback)

  const tabs = [
    { key: 'all',          label: `All (${contracts.length})` },
    { key: 'approved',     label: `Approved (${approved.length})` },
    { key: 'pending',      label: `In Progress (${pending.length})` },
    { key: 'needsChanges', label: `Needs Changes (${needsChanges.length})` },
    { key: 'rejected',     label: `Rejected (${rejected.length})` },
  ]

  const displayed = {
    all:          contracts,
    approved:     approved,
    pending:      pending,
    needsChanges: needsChanges,
    rejected:     rejected,
  }[activeTab]

  const statusColor = (status) => STATUS_BADGE_COLORS[status] ?? 'bg-gray-100 text-gray-600'

  return (
    <main className="md:ml-64 pt-16 md:pt-0 p-4 sm:p-6 lg:p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">My Submissions</h1>
        <p className="text-gray-500 text-sm mt-1">
          Track the review progress of contracts you've submitted
        </p>
      </div>

      {/* Stat cards - responsive grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 mb-6 sm:mb-8">
        {[
          { label: 'Approved',      count: approved.length,     icon: <CheckCircle size={18} className="text-green-500" />,  bg: 'bg-green-50',  text: 'text-green-700' },
          { label: 'In Progress',   count: pending.length,      icon: <Clock size={18} className="text-yellow-500" />,       bg: 'bg-yellow-50', text: 'text-yellow-700' },
          { label: 'Needs Changes', count: needsChanges.length, icon: <AlertTriangle size={18} className="text-orange-500" />,bg: 'bg-orange-50', text: 'text-orange-700' },
          { label: 'Rejected',      count: rejected.length,     icon: <XCircle size={18} className="text-red-500" />,        bg: 'bg-red-50',    text: 'text-red-700' },
        ].map(stat => (
          <div key={stat.label} className={`${stat.bg} rounded-xl sm:rounded-2xl p-3 sm:p-5 flex items-center gap-2 sm:gap-4`}>
            <div className="p-1.5 sm:p-2 bg-white rounded-lg sm:rounded-xl shadow-sm">{stat.icon}</div>
            <div>
              <p className={`text-lg sm:text-2xl font-bold ${stat.text}`}>{stat.count}</p>
              <p className="text-[10px] sm:text-xs text-gray-500 font-medium">{stat.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Quick action banner */}
      <div className="mb-6 p-3 sm:p-4 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
        style={{ background: '#fffbeb', border: '1px solid #fde68a' }}>
        <div className="flex items-center gap-2 sm:gap-3">
          <Send size={16} sm:size={18} style={{ color: '#D4A017' }} />
          <div>
            <p className="text-xs sm:text-sm font-semibold" style={{ color: '#92400e' }}>
              Need to submit a contract for review?
            </p>
            <p className="text-[10px] sm:text-xs" style={{ color: '#b45309' }}>
              Go to Contracts, open a Draft, and click "Submit for Review"
            </p>
          </div>
        </div>
        <button onClick={() => navigate('/contracts')}
          className="text-xs sm:text-sm font-bold px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl text-white flex-shrink-0"
          style={{ background: '#D4A017' }}>
          Go to Contracts
        </button>
      </div>

      {/* Tabs - horizontal scroll on mobile */}
      <div className="flex gap-1 mb-4 bg-gray-100 p-1 rounded-xl w-full overflow-x-auto">
        {tabs.map(t => (
          <button key={t.key} onClick={() => setActiveTab(t.key)}
            className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap
              ${activeTab === t.key
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-500 hover:text-gray-700'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* Desktop table (hidden on mobile) */}
      <div className="hidden sm:block bg-white rounded-2xl border border-gray-100 overflow-hidden">
        {loading ? (
          <div className="p-8 space-y-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="animate-pulse flex gap-4">
                <div className="bg-gray-100 rounded h-4 flex-1" />
                <div className="bg-gray-100 rounded h-4 w-24" />
                <div className="bg-gray-100 rounded h-4 w-20" />
              </div>
            ))}
          </div>
        ) : displayed.length === 0 ? (
          <div className="py-20 text-center text-gray-400">
            <FileText size={48} className="mx-auto mb-3 opacity-20" />
            <p className="text-sm font-medium">No contracts here yet</p>
            <p className="text-xs mt-1">
              {activeTab === 'approved'
                ? 'Your approved contracts will appear here'
                : activeTab === 'pending'
                  ? 'Contracts currently under review will appear here'
                  : activeTab === 'needsChanges'
                    ? 'Contracts that need your attention will appear here'
                    : activeTab === 'rejected'
                      ? 'Rejected contracts will appear here'
                      : 'Submit a contract for review to get started'}
            </p>
            {activeTab === 'all' && (
              <button onClick={() => navigate('/contracts')}
                className="mt-4 text-sm font-semibold"
                style={{ color: '#D4A017' }}>
                Go to Contracts →
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-12 gap-4 px-6 py-3 bg-gray-50 border-b border-gray-100
              text-xs font-medium text-gray-500 uppercase tracking-wide">
              <div className="col-span-4">Contract</div>
              <div className="col-span-2">Type</div>
              <div className="col-span-2">Reviewers</div>
              <div className="col-span-2">Status</div>
              <div className="col-span-1">Updated</div>
              <div className="col-span-1"></div>
            </div>

            <div className="divide-y divide-gray-50">
              {displayed.map(c => (
                <div key={c.contractId}
                  className="grid grid-cols-12 gap-4 px-6 py-4 items-start hover:bg-gray-50 transition-colors">

                  <div className="col-span-4">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {c.contractTitle}
                    </p>
                    {c.latestFeedback && (
                      <p className="text-xs text-orange-600 mt-1 italic">
                        ↩ "{c.latestFeedback}"
                      </p>
                    )}
                    {c.timeline?.length > 0 && (
                      <div className="mt-1.5 space-y-0.5">
                        {c.timeline.slice(-2).map((h, i) => (
                          <p key={i} className="text-xs text-gray-400">
                            {h.actedByFullName}: {h.fromStatus} → {h.toStatus}
                          </p>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="col-span-2">
                    <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-md">
                      {c.contractType}
                    </span>
                  </div>

                  <div className="col-span-2">
                    <div className="space-y-0.5">
                      {c.reviewers?.length > 0
                        ? c.reviewers.map((r, i) => (
                            <p key={i} className="text-xs text-gray-600 truncate">{r}</p>
                          ))
                        : <p className="text-xs text-gray-400">Not assigned yet</p>
                      }
                    </div>
                  </div>

                  <div className="col-span-2">
                    <span className={`inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full font-medium ${statusColor(c.contractStatus)}`}>
                      {c.contractStatus === 'Approved'      && <CheckCircle size={10} />}
                      {c.contractStatus === 'Submitted'     && <Clock size={10} />}
                      {c.contractStatus === 'UnderReview'   && <Clock size={10} />}
                      {c.contractStatus === 'LawyerApproved'&& <TrendingUp size={10} />}
                      {c.contractStatus === 'Rejected'      && <XCircle size={10} />}
                      {c.contractStatus}
                    </span>
                  </div>

                  <div className="col-span-1">
                    <p className="text-xs text-gray-400">
                      {new Date(c.updatedAt).toLocaleDateString('en-PH', {
                        month: 'short', day: 'numeric'
                      })}
                    </p>
                  </div>

                  <div className="col-span-1 flex justify-end">
                    <button onClick={() => navigate(`/contracts/${c.contractId}`)}
                      className="text-gray-300 hover:text-gray-500 transition-colors">
                      <ChevronRight size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Mobile cards */}
      <div className="sm:hidden space-y-3">
        {loading ? (
          [...Array(4)].map((_, i) => (
            <div key={i} className="animate-pulse bg-white rounded-2xl border border-gray-100 p-4 h-24" />
          ))
        ) : displayed.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-100 py-12 text-center text-gray-400">
            <FileText size={36} className="mx-auto mb-2 opacity-20" />
            <p className="text-sm font-medium">No contracts here yet</p>
            {activeTab === 'all' && (
              <button onClick={() => navigate('/contracts')}
                className="mt-3 text-sm font-semibold" style={{ color: '#D4A017' }}>
                Go to Contracts
              </button>
            )}
          </div>
        ) : (
          displayed.map(c => (
            <div key={c.contractId} className="bg-white rounded-2xl border border-gray-100 p-4">
              <div className="flex items-start justify-between mb-2">
                <div className="flex-1">
                  <p className="text-sm font-semibold text-gray-900">{c.contractTitle}</p>
                  <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-md inline-block mt-1">
                    {c.contractType}
                  </span>
                </div>
                <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-medium ml-2 flex-shrink-0 ${statusColor(c.contractStatus)}`}>
                  {c.contractStatus === 'Approved' && <CheckCircle size={10} />}
                  {c.contractStatus === 'Rejected' && <XCircle size={10} />}
                  {c.contractStatus}
                </span>
              </div>

              {c.latestFeedback && (
                <p className="text-xs text-orange-600 mb-2 italic">↩ "{c.latestFeedback}"</p>
              )}

              <div className="flex items-center justify-between pt-2 border-t border-gray-50">
                <div className="text-xs text-gray-400">
                  {c.reviewers?.length > 0 ? (
                    <span>{c.reviewers[0]}{c.reviewers.length > 1 ? ` +${c.reviewers.length - 1}` : ''}</span>
                  ) : (
                    'No reviewers assigned'
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <p className="text-xs text-gray-400">
                    {new Date(c.updatedAt).toLocaleDateString('en-PH', { month: 'short', day: 'numeric' })}
                  </p>
                  <button onClick={() => navigate(`/contracts/${c.contractId}`)}
                    className="text-amber-600 hover:text-amber-700">
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </main>
  )
}

// ── Lawyer / Admin View ───────────────────────────────────
function LawyerAdminApprovalsView() {
  const { user }  = useAuth()
  const navigate  = useNavigate()

  const [approvals, setApprovals]       = useState([])
  const [myPending, setMyPending]       = useState([])
  const [loading, setLoading]           = useState(true)
  const [activeTab, setActiveTab]       = useState('pending')
  const [selectedApproval, setSelected] = useState(null)

  useEffect(() => { fetchData() }, [])

  async function fetchData() {
    try {
      const [allRes, pendingRes] = await Promise.all([
        api.get('/approvals'),
        api.get('/approvals/my-pending')
      ])
      setApprovals(allRes.data)
      setMyPending(pendingRes.data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const displayed = activeTab === 'pending' ? myPending : approvals

  return (
    <main className="md:ml-64 pt-16 md:pt-0 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Approvals</h1>
          <p className="text-gray-500 text-sm mt-1">
            {user?.role === 'Lawyer'
              ? 'Review contracts submitted to you by staff'
              : 'Make final approval decisions on contracts forwarded by lawyers'}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 bg-gray-100 p-1 rounded-xl w-fit">
        {[
          { key: 'pending', label: `My Pending (${myPending.length})` },
          { key: 'all',     label: `All Approvals (${approvals.length})` },
        ].map(t => (
          <button key={t.key} onClick={() => setActiveTab(t.key)}
            className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap
              ${activeTab === t.key
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-500 hover:text-gray-700'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* Desktop list */}
      <div className="hidden sm:block bg-white rounded-2xl border border-gray-100 overflow-hidden">
        {loading ? (
          <div className="p-8 space-y-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="animate-pulse flex gap-4">
                <div className="bg-gray-100 rounded h-4 flex-1" />
                <div className="bg-gray-100 rounded h-4 w-24" />
                <div className="bg-gray-100 rounded h-4 w-20" />
              </div>
            ))}
          </div>
        ) : displayed.length === 0 ? (
          <div className="py-20 text-center text-gray-400">
            <CheckCircle size={48} className="mx-auto mb-3 opacity-20" />
            <p className="text-sm font-medium">
              {activeTab === 'pending' ? 'No pending approvals for you' : 'No approvals yet'}
            </p>
            <p className="text-xs mt-1">
              {activeTab === 'pending'
                ? 'Pending approvals assigned to you will appear here'
                : 'Approvals will appear here as contracts move through the workflow'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-50">
            {displayed.map(a => (
              <div key={a.approvalId}
                className="px-6 py-4 flex items-start gap-4 hover:bg-gray-50 transition-colors">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <button
                      onClick={() => navigate(`/contracts/${a.contractId}`)}
                      className="text-sm font-semibold text-gray-900 hover:text-blue-600 transition-colors truncate text-left">
                      {a.contractTitle}
                    </button>
                  </div>
                  <p className="text-xs text-gray-400">
                    Assigned to <span className="font-medium text-gray-600">{a.assignedToFullName}</span>
                    {' · '}
                    Requested by <span className="font-medium text-gray-600">{a.requestedByFullName}</span>
                  </p>
                  {a.comments && (
                    <p className="text-xs text-gray-500 mt-1 italic">"{a.comments}"</p>
                  )}
                  {a.history?.length > 0 && (
                    <div className="mt-2 space-y-1">
                      {a.history.slice(-2).map((h, i) => (
                        <div key={i} className="flex items-center gap-2 text-xs text-gray-400">
                          <div className="w-1.5 h-1.5 rounded-full bg-gray-300 flex-shrink-0" />
                          <span>
                            {h.actedByFullName} — {h.fromStatus} → {h.toStatus}
                            {h.remarks && <span className="italic ml-1">"{h.remarks}"</span>}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-3 flex-shrink-0">
                  <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${STATUS_COLORS[a.status] ?? 'bg-gray-100 text-gray-600'}`}>
                    {a.status === 'Pending' && <Clock size={10} className="inline mr-1" />}
                    {a.status}
                  </span>
                  <button
                    onClick={() => navigate(`/contracts/${a.contractId}`)}
                    className="text-xs font-medium px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors">
                    View
                  </button>
                  {a.status === 'Pending' && (
                    <button onClick={() => setSelected(a)}
                      className="text-xs font-bold px-3 py-1.5 rounded-lg text-white bg-amber-600 hover:bg-amber-700">
                      Decide
                    </button>
                  )}
                  <p className="text-xs text-gray-400 whitespace-nowrap">
                    {new Date(a.createdAt).toLocaleDateString('en-PH', {
                      month: 'short', day: 'numeric'
                    })}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Mobile cards */}
      <div className="sm:hidden space-y-3">
        {loading ? (
          [...Array(4)].map((_, i) => (
            <div key={i} className="animate-pulse bg-white rounded-2xl border border-gray-100 p-4 h-24" />
          ))
        ) : displayed.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-100 py-12 text-center text-gray-400">
            <CheckCircle size={36} className="mx-auto mb-2 opacity-20" />
            <p className="text-sm font-medium">
              {activeTab === 'pending' ? 'No pending approvals' : 'No approvals yet'}
            </p>
          </div>
        ) : (
          displayed.map(a => (
            <div key={a.approvalId} className="bg-white rounded-2xl border border-gray-100 p-4">
              <div className="flex items-start justify-between mb-2">
                <div className="flex-1">
                  <button
                    onClick={() => navigate(`/contracts/${a.contractId}`)}
                    className="text-sm font-semibold text-gray-900 hover:text-amber-600 text-left">
                    {a.contractTitle}
                  </button>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ml-2 flex-shrink-0 ${STATUS_COLORS[a.status] ?? 'bg-gray-100 text-gray-600'}`}>
                  {a.status}
                </span>
              </div>

              <p className="text-xs text-gray-400 mb-2">
                {a.assignedToFullName} · by {a.requestedByFullName}
              </p>

              {a.comments && (
                <p className="text-xs text-gray-500 italic mb-2">"{a.comments}"</p>
              )}

              <div className="flex items-center justify-between pt-2 border-t border-gray-50">
                <p className="text-xs text-gray-400">
                  {new Date(a.createdAt).toLocaleDateString('en-PH', { month: 'short', day: 'numeric' })}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => navigate(`/contracts/${a.contractId}`)}
                    className="text-xs font-medium px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600">
                    View
                  </button>
                  {a.status === 'Pending' && (
                    <button onClick={() => setSelected(a)}
                      className="text-xs font-bold px-3 py-1.5 rounded-lg text-white bg-amber-600">
                      Decide
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {selectedApproval && (
        <DecideModal
          approval={selectedApproval}
          onClose={() => setSelected(null)}
          onDecided={fetchData}
        />
      )}
    </main>
  )
}

// ── Main export ───────────────────────────────────────────
export default function Approvals() {
  const { user } = useAuth()

  return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar active="Approvals" />
      {user?.role === 'Staff'
        ? <StaffApprovalsView />
        : <LawyerAdminApprovalsView />
      }
    </div>
  )
}