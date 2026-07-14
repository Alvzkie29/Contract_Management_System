import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import {
  FileText, Plus, Search, Filter, ChevronRight,
  Calendar, Clock, CheckCircle, XCircle, Archive
} from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import api from '../../api/axios'
import Sidebar from '../../components/Sidebar'

const STATUS_COLORS = {
  Draft:          'text-gray-600 font-medium',
  Submitted:      'text-blue-600 font-medium',
  UnderReview:    'text-yellow-700 font-medium',
  LawyerApproved: 'text-indigo-600 font-medium',
  Approved:       'text-green-700 font-medium',
  Rejected:       'text-red-600 font-medium',
  Expired:        'text-orange-600 font-medium',
  Archived:       'text-gray-500 font-medium',
}

const STATUS_BADGE_COLORS = {
  Draft:          'bg-gray-100 text-gray-600',
  Submitted:      'bg-blue-100 text-blue-600',
  UnderReview:    'bg-yellow-100 text-yellow-700',
  LawyerApproved: 'bg-indigo-100 text-indigo-600',
  Approved:       'bg-green-100 text-green-700',
  Rejected:       'bg-red-100 text-red-600',
  Expired:        'bg-orange-100 text-orange-600',
  Archived:       'bg-gray-100 text-gray-500',
}

const STATUS_ICONS = {
  Draft:       <Clock size={12} />,
  Submitted:   <FileText size={12} />,
  UnderReview: <Clock size={12} />,
  Approved:    <CheckCircle size={12} />,
  Rejected:    <XCircle size={12} />,
  Expired:     <Calendar size={12} />,
  Archived:    <Archive size={12} />,
}

function buildContentFromTemplate(prefill) {
  if (!prefill) return ''
  
  let content = ''
  
  if (prefill.defaultContent) {
    content += prefill.defaultContent + '\n\n'
  }
  
  if (prefill.clauses?.length > 0) {
    prefill.clauses.forEach((clause, i) => {
      content += `${i + 1}. ${clause.clauseTitle.toUpperCase()}\n`
      content += `${clause.clauseBody}\n`
      if (clause.isOptional) {
        content += '[Optional Clause]\n'
      }
      content += '\n'
    })
  }
  
  return content.trim()
}

function CreateContractModal({ onClose, onCreated, prefill }) {
  const [form, setForm] = useState({
    title:         '',
    contractType:  prefill?.contractType ?? 'NDA',
    partyOneName:  '',
    partyOneEmail: '',
    partyTwoName:  '',
    partyTwoEmail: '',
    content:       buildContentFromTemplate(prefill),
    startDate:     '',
    expiryDate:    '',
    changeNote:    prefill ? `Created from template: ${prefill.title}` : 'Initial draft',
    templateId:    prefill?.templateId ?? null
  })
  
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const contractTypes = ['NDA', 'Employment', 'Lease', 'Service', 'MOA', 'Retainer', 'Other']

  const handleChange = e => {
    setForm({ ...form, [e.target.name]: e.target.value })
    setError('')
  }

  const handleSubmit = async e => {
    e.preventDefault()
    setLoading(true)
    try {
      const payload = {
        ...form,
        startDate:  form.startDate  || null,
        expiryDate: form.expiryDate || null,
      }
      const { data } = await api.post('/contracts', payload)
      onCreated(data)
      onClose()
    } catch (err) {
      setError(err.response?.data?.message ?? 'Failed to create contract.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center z-50 px-0 sm:px-4">
      <div className="bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl w-full sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 sticky top-0 bg-white z-10">
          <h2 className="text-lg font-bold text-gray-900">New Contract</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">&times;</button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {prefill && (
            <div className="flex items-center gap-2 text-xs px-3 py-2 rounded-lg bg-amber-50 text-amber-800 border border-amber-200">
              <FileText size={13} />
              Using template: <span className="font-semibold">{prefill.title}</span>
            </div>
          )}

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg">
              {error}
            </div>
          )}

          {/* Title + Type */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Contract Title</label>
              <input
                name="title"
                value={form.title}
                onChange={handleChange}
                required
                placeholder="e.g. NDA - Reyes vs. Tan Holdings"
                className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Contract Type</label>
              <select
                name="contractType"
                value={form.contractType}
                onChange={handleChange}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-400">
                {contractTypes.map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Change Note</label>
              <input
                name="changeNote"
                value={form.changeNote}
                onChange={handleChange}
                placeholder="Initial draft"
                className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>
          </div>

          {/* Parties */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Party One Name</label>
              <input
                name="partyOneName"
                value={form.partyOneName}
                onChange={handleChange}
                required
                placeholder="First party"
                className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Party One Email</label>
              <input
                name="partyOneEmail"
                value={form.partyOneEmail}
                onChange={handleChange}
                type="email"
                placeholder="optional"
                className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Party Two Name</label>
              <input
                name="partyTwoName"
                value={form.partyTwoName}
                onChange={handleChange}
                required
                placeholder="Second party"
                className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Party Two Email</label>
              <input
                name="partyTwoEmail"
                value={form.partyTwoEmail}
                onChange={handleChange}
                type="email"
                placeholder="optional"
                className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>
          </div>

          {/* Dates */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
              <input
                name="startDate"
                value={form.startDate}
                onChange={handleChange}
                type="date"
                className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Expiry Date</label>
              <input
                name="expiryDate"
                value={form.expiryDate}
                onChange={handleChange}
                type="date"
                className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>
          </div>

          {/* Content */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Contract Content</label>
            <textarea
              name="content"
              value={form.content}
              onChange={handleChange}
              rows={6}
              placeholder="Enter the full contract text here..."
              className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 resize-none"
            />
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 border border-gray-200 text-gray-600 py-2.5 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors">
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-amber-600 text-white py-2.5 rounded-lg text-sm font-semibold hover:bg-amber-700 transition-colors disabled:opacity-50">
              {loading ? 'Creating...' : 'Create Contract'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function Contracts() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [contracts, setContracts] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [showModal, setShowModal] = useState(false)
  const location = useLocation()

  const statuses = ['All', 'Draft', 'Submitted', 'UnderReview', 'Approved', 'Rejected', 'Expired', 'Archived']

  useEffect(() => {
    fetchContracts()
  }, [])

  useEffect(() => {
    if (location.state?.useTemplate) {
      setShowModal(true)
    }
  }, [location.state])

  async function fetchContracts() {
    try {
      const { data } = await api.get('/contracts')
      setContracts(data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const filtered = contracts.filter(c => {
    const matchesSearch = c.title.toLowerCase().includes(search.toLowerCase()) ||
      c.partyOneName.toLowerCase().includes(search.toLowerCase()) ||
      c.partyTwoName.toLowerCase().includes(search.toLowerCase())
    const matchesStatus = statusFilter === 'All' || c.status === statusFilter
    return matchesSearch && matchesStatus
  })

  const canCreate = user?.role === 'Lawyer' || user?.role === 'Admin' || user?.role === 'Staff'

  return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar active="Contracts" />

      <main className="md:ml-64 pt-16 md:pt-0 p-4 sm:p-6 lg:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-3">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Contracts</h1>
            <p className="text-gray-500 text-sm mt-1">
              {contracts.length} contract{contracts.length !== 1 ? 's' : ''} in your firm
            </p>
          </div>
          {canCreate && (
            <button
              onClick={() => setShowModal(true)}
              className="flex items-center justify-center gap-2 bg-amber-600 text-white px-4 sm:px-5 py-2.5 rounded-xl text-sm font-semibold hover:bg-amber-700 transition-colors">
              <Plus size={16} />
              <span className="hidden sm:inline">New Contract</span>
              <span className="sm:hidden">New</span>
            </button>
          )}
        </div>

        {/* Search + Filter */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search by title or party name..."
              className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter size={16} className="text-gray-400" />
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              className="border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400">
              {statuses.map(s => <option key={s}>{s}</option>)}
            </select>
          </div>
        </div>

        {/* Desktop table (hidden on mobile) */}
        <div className="hidden sm:block bg-white rounded-2xl border border-gray-100 overflow-hidden">
          {loading ? (
            <div className="p-8 space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="animate-pulse flex gap-4">
                  <div className="bg-gray-100 rounded h-4 flex-1" />
                  <div className="bg-gray-100 rounded h-4 w-24" />
                  <div className="bg-gray-100 rounded h-4 w-20" />
                  <div className="bg-gray-100 rounded h-4 w-16" />
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-20 text-center text-gray-400">
              <FileText size={48} className="mx-auto mb-3 opacity-20" />
              <p className="text-sm font-medium">No contracts found</p>
              <p className="text-xs mt-1">
                {search || statusFilter !== 'All'
                  ? 'Try adjusting your search or filter'
                  : 'Create your first contract to get started'}
              </p>
              {canCreate && !search && statusFilter === 'All' && (
                <button
                  onClick={() => setShowModal(true)}
                  className="mt-4 text-amber-600 text-sm font-medium hover:underline">
                  Create contract
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-12 gap-4 px-6 py-3 bg-gray-50 border-b border-gray-100 text-xs font-medium text-gray-500 uppercase tracking-wide">
                <div className="col-span-4">Title</div>
                <div className="col-span-2">Type</div>
                <div className="col-span-2">Parties</div>
                <div className="col-span-2">Expiry</div>
                <div className="col-span-1">Status</div>
                <div className="col-span-1"></div>
              </div>

              <div className="divide-y divide-gray-50">
                {filtered.map(c => (
                  <button
                    key={c.contractId}
                    onClick={() => navigate(`/contracts/${c.contractId}`)}
                    className="w-full grid grid-cols-12 gap-4 px-6 py-4 hover:bg-gray-50 transition-colors text-left items-center">
                    <div className="col-span-4">
                      <p className="text-sm font-medium text-gray-900 truncate">{c.title}</p>
                      <p className="text-xs text-gray-400 mt-0.5">{c.versionCount} version{c.versionCount !== 1 ? 's' : ''}</p>
                    </div>
                    <div className="col-span-2">
                      <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-md">
                        {c.contractType}
                      </span>
                    </div>
                    <div className="col-span-2">
                      <p className="text-xs text-gray-600 truncate">{c.partyOneName}</p>
                      <p className="text-xs text-gray-400 truncate">{c.partyTwoName}</p>
                    </div>
                    <div className="col-span-2">
                      <p className="text-xs text-gray-600">
                        {c.expiryDate
                          ? new Date(c.expiryDate).toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' })
                          : '—'}
                      </p>
                    </div>
                    <div className="col-span-1">
                      <span className={`inline-flex items-center gap-1 text-xs px-2 py-1 rounded-full font-medium ${STATUS_BADGE_COLORS[c.status] ?? 'bg-gray-100 text-gray-600'}`}>
                        {STATUS_ICONS[c.status]}
                        {c.status}
                      </span>
                    </div>
                    <div className="col-span-1 flex justify-end">
                      <ChevronRight size={16} className="text-gray-300" />
                    </div>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Mobile cards (hidden on desktop) */}
        <div className="sm:hidden space-y-3">
          {loading ? (
            [...Array(5)].map((_, i) => (
              <div key={i} className="animate-pulse bg-white rounded-2xl border border-gray-100 p-4 h-28" />
            ))
          ) : filtered.length === 0 ? (
            <div className="bg-white rounded-2xl border border-gray-100 py-12 text-center text-gray-400">
              <FileText size={36} className="mx-auto mb-2 opacity-20" />
              <p className="text-sm font-medium">No contracts found</p>
              {canCreate && !search && statusFilter === 'All' && (
                <button
                  onClick={() => setShowModal(true)}
                  className="mt-3 text-amber-600 text-sm font-medium">
                  Create contract
                </button>
              )}
            </div>
          ) : (
            filtered.map(c => (
              <button
                key={c.contractId}
                onClick={() => navigate(`/contracts/${c.contractId}`)}
                className="w-full bg-white rounded-2xl border border-gray-100 p-4 text-left hover:bg-gray-50 transition-colors">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-gray-900">{c.title}</p>
                    <p className="text-xs text-gray-400 mt-0.5">{c.versionCount} version{c.versionCount !== 1 ? 's' : ''}</p>
                  </div>
                  <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-medium ml-2 flex-shrink-0 ${STATUS_BADGE_COLORS[c.status] ?? 'bg-gray-100 text-gray-600'}`}>
                    {STATUS_ICONS[c.status]}
                    {c.status}
                  </span>
                </div>

                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-md">
                    {c.contractType}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <div className="text-gray-600">
                    <span className="text-gray-400">Parties:</span> {c.partyOneName.split(' ')[0]} & {c.partyTwoName.split(' ')[0]}
                  </div>
                  <div className="text-gray-400">
                    {c.expiryDate
                      ? `Expires: ${new Date(c.expiryDate).toLocaleDateString('en-PH', { month: 'short', day: 'numeric' })}`
                      : 'No expiry'}
                  </div>
                  <ChevronRight size={16} className="text-gray-300" />
                </div>
              </button>
            ))
          )}
        </div>
      </main>

      {showModal && (
        <CreateContractModal
          onClose={() => setShowModal(false)}
          onCreated={contract => setContracts(prev => [contract, ...prev])}
          prefill={location.state?.useTemplate}
        />
      )}
    </div>
  )
} 