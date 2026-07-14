import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertTriangle, CheckCircle, Plus, Shield } from 'lucide-react'
import api from '../../api/axios'
import Sidebar from '../../components/Sidebar'
import { useAuth } from '../../contexts/AuthContext'

const FLAG_TYPES = [
  'MissingClause',
  'ExpiredParty',
  'SignatureRequired',
  'ComplianceViolation',
  'Other'
]

const FLAG_COLORS = {
  MissingClause:       'text-orange-600',
  ExpiredParty:        'text-red-600',
  SignatureRequired:   'text-blue-600',
  ComplianceViolation: 'text-purple-600',
  Other:               'text-gray-600',
}

function RaiseFlagModal({ onClose, onRaised }) {
  const [contracts, setContracts] = useState([])
  const [form, setForm] = useState({
    contractId:  '',
    flagType:    'MissingClause',
    description: ''
  })
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState('')

  useEffect(() => {
    api.get('/contracts').then(r =>
      setContracts(r.data.filter(c =>
        !['Archived', 'Expired'].includes(c.status)))
    ).catch(console.error)
  }, [])

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    try {
      await api.post('/complianceflags', form)
      onRaised()
      onClose()
    } catch (err) {
      setError(err.response?.data?.message ?? 'Failed to raise flag.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="text-lg font-bold text-gray-900">Raise Compliance Flag</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">&times;</button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg">
              {error}
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
              Contract
            </label>
            <select
              value={form.contractId}
              onChange={e => setForm({...form, contractId: e.target.value})}
              required
              className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2">
              <option value="">Select a contract...</option>
              {contracts.map(c => (
                <option key={c.contractId} value={c.contractId}>
                  {c.title} ({c.status})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
              Flag Type
            </label>
            <select
              value={form.flagType}
              onChange={e => setForm({...form, flagType: e.target.value})}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2">
              {FLAG_TYPES.map(t => <option key={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
              Description
            </label>
            <textarea
              value={form.description}
              onChange={e => setForm({...form, description: e.target.value})}
              required
              rows={3}
              placeholder="Describe the compliance issue in detail..."
              className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 resize-none"
            />
          </div>
          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose}
              className="flex-1 border border-gray-200 text-gray-600 py-2.5 rounded-xl text-sm font-medium hover:bg-gray-50">
              Cancel
            </button>
            <button type="submit" disabled={loading}
              className="flex-1 py-2.5 rounded-xl text-sm font-bold text-white disabled:opacity-50"
              style={{ background: '#D4A017' }}>
              {loading ? 'Raising...' : 'Raise Flag'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function ComplianceFlags() {
  const { user }  = useAuth()
  const navigate  = useNavigate()
  const [flags, setFlags]         = useState([])
  const [loading, setLoading]     = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [filter, setFilter]       = useState('unresolved')

  useEffect(() => { fetchFlags() }, [])

  async function fetchFlags() {
    try {
      const { data } = await api.get('/complianceflags')
      setFlags(data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  async function handleResolve(flagId) {
    if (!window.confirm('Mark this flag as resolved?')) return
    try {
      await api.patch(`/complianceflags/${flagId}/resolve`)
      setFlags(prev => prev.map(f =>
        f.flagId === flagId
          ? { ...f, isResolved: true, resolvedAt: new Date().toISOString() }
          : f
      ))
    } catch (err) {
      alert(err.response?.data?.message ?? 'Failed to resolve flag.')
    }
  }

  const displayed = flags.filter(f =>
    filter === 'all'
      ? true
      : filter === 'unresolved'
        ? !f.isResolved
        : f.isResolved
  )

  const unresolvedCount = flags.filter(f => !f.isResolved).length

  return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar active="Compliance" />
      <main className="md:ml-64 pt-16 md:pt-0 p-4 sm:p-6 lg:p-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Compliance Flags</h1>
            <p className="text-gray-500 text-sm mt-1">
              {unresolvedCount > 0
                ? `${unresolvedCount} unresolved flag${unresolvedCount !== 1 ? 's' : ''} require attention`
                : 'All flags resolved'}
            </p>
          </div>
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white"
            style={{ background: '#D4A017' }}>
            <Plus size={16} />
            Raise Flag
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mb-6 bg-gray-100 p-1 rounded-xl w-fit">
          {[
            { key: 'unresolved', label: `Unresolved (${unresolvedCount})` },
            { key: 'resolved',   label: `Resolved (${flags.filter(f => f.isResolved).length})` },
            { key: 'all',        label: `All (${flags.length})` },
          ].map(t => (
            <button key={t.key} onClick={() => setFilter(t.key)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors
                ${filter === t.key ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>
              {t.label}
            </button>
          ))}
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
          {loading ? (
            <div className="p-8 space-y-4">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="animate-pulse flex gap-4">
                  <div className="bg-gray-100 rounded h-4 w-20" />
                  <div className="bg-gray-100 rounded h-4 flex-1" />
                  <div className="bg-gray-100 rounded h-4 w-24" />
                </div>
              ))}
            </div>
          ) : displayed.length === 0 ? (
            <div className="py-20 text-center text-gray-400">
              <Shield size={48} className="mx-auto mb-3 opacity-20" />
              <p className="text-sm font-medium">
                {filter === 'unresolved' ? 'No unresolved flags' : 'No flags found'}
              </p>
              <p className="text-xs mt-1">
                {filter === 'unresolved' ? 'All compliance issues have been resolved' : 'Raise a flag to track compliance issues'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-50">
              {displayed.map(flag => (
                <div key={flag.flagId} className="px-6 py-4 flex items-start gap-4">
                  <div className={`mt-0.5 flex-shrink-0 ${flag.isResolved ? 'text-green-500' : 'text-orange-500'}`}>
                    {flag.isResolved
                      ? <CheckCircle size={18} />
                      : <AlertTriangle size={18} />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className={`text-xs font-semibold ${FLAG_COLORS[flag.flagType] ?? 'text-gray-600'}`}>
                        {flag.flagType}
                      </span>
                      <span className="text-gray-300">·</span>
                      <button
                        onClick={() => navigate(`/contracts/${flag.contractId}`)}
                        className="text-xs text-blue-600 hover:underline font-medium truncate">
                        {flag.contractTitle}
                      </button>
                    </div>
                    <p className="text-sm text-gray-700 mb-1">{flag.description}</p>
                    <p className="text-xs text-gray-400">
                      Raised by {flag.flaggedByName} · {new Date(flag.createdAt).toLocaleDateString('en-PH')}
                      {flag.isResolved && flag.resolvedAt && (
                        <span className="text-green-600 ml-2">
                          · Resolved {new Date(flag.resolvedAt).toLocaleDateString('en-PH')}
                        </span>
                      )}
                    </p>
                  </div>
                  {!flag.isResolved && (
                    <button
                      onClick={() => handleResolve(flag.flagId)}
                      className="flex-shrink-0 text-xs font-semibold px-3 py-1.5 rounded-lg border transition-colors"
                      style={{ borderColor: '#D4A017', color: '#D4A017' }}
                      onMouseEnter={e => { e.currentTarget.style.background = '#fffbeb' }}
                      onMouseLeave={e => { e.currentTarget.style.background = 'transparent' }}>
                      Resolve
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      {showModal && (
        <RaiseFlagModal
          onClose={() => setShowModal(false)}
          onRaised={fetchFlags}
        />
      )}
    </div>
  )
}