import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  ArrowLeft, FileText, Clock, CheckCircle, XCircle,
  Archive, Calendar, Edit2, Send, Trash2, History,
  AlertTriangle, Save, X, Shield, Download, Plus
} from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import api from '../../api/axios'
import Sidebar from '../../components/Sidebar'

const STATUS_COLORS = {
  Draft:          'bg-gray-100 text-gray-600',
  Submitted:      'bg-blue-100 text-blue-600',
  UnderReview:    'bg-yellow-100 text-yellow-700',
  LawyerApproved: 'bg-indigo-100 text-indigo-600',
  Approved:       'bg-green-100 text-green-700',
  Rejected:       'bg-red-100 text-red-600',
  Expired:        'bg-orange-100 text-orange-600',
  Archived:       'bg-gray-100 text-gray-500',
}

function InfoRow({ label, value }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-xs text-gray-400 uppercase tracking-wide">{label}</span>
      <span className="text-sm text-gray-900 font-medium">{value || '—'}</span>
    </div>
  )
}

export default function ContractDetail() {
  const { id }       = useParams()
  const navigate     = useNavigate()
  const { user }     = useAuth()

  const [contract, setContract]         = useState(null)
  const [versions, setVersions]         = useState([])
  const [flags, setFlags]               = useState([])
  const [lawyers, setLawyers]           = useState([])
  const [loading, setLoading]           = useState(true)
  const [editing, setEditing]           = useState(false)
  const [activeTab, setActiveTab]       = useState('details')
  const [error, setError]               = useState('')
  const [success, setSuccess]           = useState('')
  const [submitting, setSubmitting]     = useState(false)
  const [showSubmitModal, setShowSubmitModal] = useState(false)
  const [selectedLawyer, setSelectedLawyer]   = useState('')
  const [showRenewModal, setShowRenewModal] = useState(false)
  const [renewForm, setRenewForm] = useState({ newStartDate: '', newExpiryDate: '' })

  const [editForm, setEditForm] = useState({
    title: '', contractType: '', partyOneName: '', partyOneEmail: '',
    partyTwoName: '', partyTwoEmail: '', content: '',
    startDate: '', expiryDate: '', changeNote: ''
  })

  useEffect(() => {
    fetchContract()
    fetchVersions()
    fetchFlags()
    fetchLawyers()
  }, [id])

  async function handleRenew() {
  setSubmitting(true)
  setError('')
  try {
    const { data } = await api.post(`/contracts/${id}/renew`, {
      newStartDate:  renewForm.newStartDate  || null,
      newExpiryDate: renewForm.newExpiryDate || null
    })
    setSuccess('Contract renewed successfully. Redirecting to new contract...')
    setTimeout(() => navigate(`/contracts/${data.contractId}`), 1500)
  } catch (err) {
    setError(err.response?.data?.message ?? 'Failed to renew contract.')
  } finally {
    setSubmitting(false)
    setShowRenewModal(false)
  }
}

  async function fetchContract() {
    try {
      const { data } = await api.get(`/contracts/${id}`)
      setContract(data)
      setEditForm({
        title:         data.title,
        contractType:  data.contractType,
        partyOneName:  data.partyOneName,
        partyOneEmail: data.partyOneEmail ?? '',
        partyTwoName:  data.partyTwoName,
        partyTwoEmail: data.partyTwoEmail ?? '',
        content:       data.content ?? '',
        startDate:     data.startDate?.split('T')[0] ?? '',
        expiryDate:    data.expiryDate?.split('T')[0] ?? '',
        changeNote:    ''
      })
    } catch {
      setError('Contract not found.')
    } finally {
      setLoading(false)
    }
  }

  async function fetchVersions() {
    try {
      const { data } = await api.get(`/contracts/${id}/versions`)
      setVersions(data)
    } catch {
      console.error('Could not load versions')
    }
  }

  async function fetchFlags() {
    try {
      const { data } = await api.get(`/complianceflags/contract/${id}`)
      setFlags(data)
    } catch {
      console.error('Could not load flags')
    }
  }

  async function fetchLawyers() {
    try {
      const { data } = await api.get('/users')
      setLawyers(data.filter(u => u.role === 'Lawyer'))
    } catch {
      console.error('Could not load lawyers')
    }
  }

  async function handleSave() {
    setSubmitting(true)
    setError('')
    try {
      const { data } = await api.put(`/contracts/${id}`, {
        ...editForm,
        startDate:  editForm.startDate  || null,
        expiryDate: editForm.expiryDate || null,
      })
      setContract(data)
      setEditing(false)
      setSuccess('Contract updated successfully.')
      fetchVersions()
      setTimeout(() => setSuccess(''), 3000)
    } catch (err) {
      setError(err.response?.data?.message ?? 'Failed to update contract.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleSubmitForApproval() {
    if (!selectedLawyer) return
    setSubmitting(true)
    setError('')
    try {
      const { data } = await api.post(`/contracts/${id}/submit`, {
        assignedLawyerId: selectedLawyer
      })
      setContract(data)
      setShowSubmitModal(false)
      setSelectedLawyer('')
      setSuccess('Contract submitted to the assigned lawyer for review.')
      setTimeout(() => setSuccess(''), 3000)
    } catch (err) {
      setError(err.response?.data?.message ?? 'Failed to submit contract.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDelete() {
    if (!window.confirm('Archive this contract? It will not be permanently deleted.')) return
    try {
      await api.delete(`/contracts/${id}`)
      navigate('/contracts')
    } catch (err) {
      setError(err.response?.data?.message ?? 'Failed to archive contract.')
    }
  }

  async function handleDownloadPdf() {
    try {
      const response = await api.get(`/contracts/${id}/pdf`, { responseType: 'blob' })
      const url  = window.URL.createObjectURL(new Blob([response.data]))
      const link = document.createElement('a')
      link.href  = url
      link.setAttribute('download', `${contract.title}.pdf`)
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
    } catch {
      setError('Failed to generate PDF.')
    }
  }

  const canEdit = contract &&
  ['Draft', 'Rejected'].includes(contract.status) &&
  ['Staff', 'Admin'].includes(user?.role)

  const canSubmit = contract &&
  ['Draft', 'Rejected'].includes(contract.status) &&
  ['Staff', 'Admin'].includes(user?.role)

  const canDelete = contract &&
    ['Draft', 'Rejected'].includes(contract.status) &&
    user?.role === 'Admin'

  const contractTypes = ['NDA', 'Employment', 'Lease', 'Service', 'MOA', 'Retainer', 'Other']

  if (loading) return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar active="Contracts" />
      <main className="md:ml-64 pt-16 md:pt-0 p-4 sm:p-6 lg:p-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/3" />
          <div className="h-64 bg-gray-200 rounded-2xl" />
        </div>
      </main>
    </div>
  )

  return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar active="Contracts" />

      <main className="md:ml-64 pt-16 md:pt-0 p-4 sm:p-6 lg:p-8">

        {/* Back + Header */}
        <div className="mb-6">
          <button
            onClick={() => navigate('/contracts')}
            className="flex items-center gap-1 text-sm text-gray-400 hover:text-gray-600 mb-4 transition-colors">
            <ArrowLeft size={16} />
            Back to Contracts
          </button>

          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="text-2xl font-bold text-gray-900">{contract?.title}</h1>
                <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${STATUS_COLORS[contract?.status]}`}>
                  {contract?.status}
                </span>
              </div>
              <p className="text-gray-500 text-sm mt-1">
                {contract?.contractType} · Created by {contract?.createdByFullName}
                · {contract?.versionCount} version{contract?.versionCount !== 1 ? 's' : ''}
              </p>
            </div>

            {/* Action buttons */}
            <div className="flex items-center gap-2 flex-wrap">
              {/* Download PDF — always visible */}
              <button
                onClick={handleDownloadPdf}
                className="flex items-center gap-2 border border-gray-200 text-gray-600 px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors">
                <Download size={15} />
                PDF
              </button>

              {/* Edit — Staff and Admin on Draft/Rejected */}
              {canEdit && !editing && (
                <button
                  onClick={() => setEditing(true)}
                  className="flex items-center gap-2 border border-gray-200 text-gray-600 px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors">
                  <Edit2 size={15} />
                  Edit
                </button>
              )}

              {/* Submit for Review — Staff and Admin on Draft */}
              {canSubmit && !editing && (
                <button
                  onClick={() => setShowSubmitModal(true)}
                  className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors">
                  <Send size={15} />
                  Submit for Review
                </button>
              )}

              {/* Archive — Admin on Draft/Rejected */}
              {canDelete && !editing && (
                <button
                  onClick={handleDelete}
                  className="flex items-center gap-2 border border-red-200 text-red-500 px-4 py-2 rounded-lg text-sm font-medium hover:bg-red-50 transition-colors">
                  <Trash2 size={15} />
                  Archive
                </button>
              )}

              {/* Save/Cancel when editing */}
              {editing && (
                <>
                  <button
                    onClick={() => { setEditing(false); setError('') }}
                    className="flex items-center gap-2 border border-gray-200 text-gray-600 px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors">
                    <X size={15} />
                    Cancel
                  </button>
                  <button
                    onClick={handleSave}
                    disabled={submitting}
                    className="flex items-center gap-2 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
                    style={{ background: '#D4A017' }}>
                    <Save size={15} />
                    {submitting ? 'Saving...' : 'Save Changes'}
                  </button>
                </>
              )}
              {/* Renew — Lawyer and Admin on Expired contracts */}
              {contract?.status === 'Expired' &&
              ['Lawyer', 'Admin'].includes(user?.role) && !editing && (
                <button
                  onClick={() => setShowRenewModal(true)}
                  className="flex items-center gap-2 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                  style={{ background: '#16a34a' }}>
                  <CheckCircle size={15} />
                  Renew Contract
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Alerts */}
        {error && (
          <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg mb-4">
            <AlertTriangle size={16} />
            {error}
          </div>
        )}
        {success && (
          <div className="flex items-center gap-2 bg-green-50 border border-green-200 text-green-700 text-sm px-4 py-3 rounded-lg mb-4">
            <CheckCircle size={16} />
            {success}
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-1 mb-6 bg-gray-100 p-1 rounded-xl w-fit">
          {['details', 'content', 'versions', 'compliance'].map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 rounded-lg text-sm font-medium capitalize transition-colors
                ${activeTab === tab
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'}`}>
              {tab === 'versions'   ? `Versions (${versions.length})` :
               tab === 'compliance' ? `Compliance (${flags.filter(f => !f.isResolved).length} open)` :
               tab}
            </button>
          ))}
        </div>

        {/* ── Tab: Details ──────────────────────────────────── */}
        {activeTab === 'details' && (
          <div className="grid grid-cols-3 gap-6">
            <div className="col-span-2 space-y-4">
              {editing ? (
                <div className="bg-white rounded-2xl border border-gray-100 p-6 space-y-4">
                  <h3 className="font-semibold text-gray-900">Edit Contract Details</h3>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
                    <input
                      value={editForm.title}
                      onChange={e => setEditForm({...editForm, title: e.target.value})}
                      className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Contract Type</label>
                      <select
                        value={editForm.contractType}
                        onChange={e => setEditForm({...editForm, contractType: e.target.value})}
                        className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-400">
                        {contractTypes.map(t => <option key={t}>{t}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Change Note</label>
                      <input
                        value={editForm.changeNote}
                        onChange={e => setEditForm({...editForm, changeNote: e.target.value})}
                        placeholder="What changed in this version?"
                        className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Party One Name</label>
                      <input value={editForm.partyOneName}
                        onChange={e => setEditForm({...editForm, partyOneName: e.target.value})}
                        className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-400" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Party One Email</label>
                      <input value={editForm.partyOneEmail}
                        onChange={e => setEditForm({...editForm, partyOneEmail: e.target.value})}
                        className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-400" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Party Two Name</label>
                      <input value={editForm.partyTwoName}
                        onChange={e => setEditForm({...editForm, partyTwoName: e.target.value})}
                        className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-400" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Party Two Email</label>
                      <input value={editForm.partyTwoEmail}
                        onChange={e => setEditForm({...editForm, partyTwoEmail: e.target.value})}
                        className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-400" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
                      <input type="date" value={editForm.startDate}
                        onChange={e => setEditForm({...editForm, startDate: e.target.value})}
                        className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-400" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Expiry Date</label>
                      <input type="date" value={editForm.expiryDate}
                        onChange={e => setEditForm({...editForm, expiryDate: e.target.value})}
                        className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-400" />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-white rounded-2xl border border-gray-100 p-6">
                  <h3 className="font-semibold text-gray-900 mb-4">Contract Details</h3>
                  <div className="grid grid-cols-2 gap-6">
                    <InfoRow label="Contract Type"   value={contract?.contractType} />
                    <InfoRow label="Status"          value={contract?.status} />
                    <InfoRow label="Party One"       value={contract?.partyOneName} />
                    <InfoRow label="Party One Email" value={contract?.partyOneEmail} />
                    <InfoRow label="Party Two"       value={contract?.partyTwoName} />
                    <InfoRow label="Party Two Email" value={contract?.partyTwoEmail} />
                    <InfoRow label="Start Date"
                      value={contract?.startDate
                        ? new Date(contract.startDate).toLocaleDateString('en-PH', { year:'numeric', month:'long', day:'numeric' })
                        : null} />
                    <InfoRow label="Expiry Date"
                      value={contract?.expiryDate
                        ? new Date(contract.expiryDate).toLocaleDateString('en-PH', { year:'numeric', month:'long', day:'numeric' })
                        : null} />
                    <InfoRow label="Created"
                      value={new Date(contract?.createdAt).toLocaleDateString('en-PH', { year:'numeric', month:'long', day:'numeric' })} />
                    <InfoRow label="Last Updated"
                      value={new Date(contract?.updatedAt).toLocaleDateString('en-PH', { year:'numeric', month:'long', day:'numeric' })} />
                  </div>
                </div>
              )}
            </div>

            {/* Right sidebar */}
            <div className="space-y-4">
              {/* Status timeline */}
              <div className="bg-white rounded-2xl border border-gray-100 p-5">
                <h3 className="font-semibold text-gray-900 mb-3 text-sm">Status Timeline</h3>
                <div className="space-y-2">
                  {['Draft','Submitted','UnderReview','LawyerApproved','Approved'].map(s => {
                    const order    = ['Draft','Submitted','UnderReview','LawyerApproved','Approved','Rejected','Expired','Archived']
                    const curIdx   = order.indexOf(contract?.status)
                    const stepIdx  = order.indexOf(s)
                    const isDone   = curIdx >= stepIdx
                    const isCurrent = contract?.status === s
                    return (
                      <div key={s} className="flex items-center gap-2">
                        <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0`}
                          style={{
                            background: isCurrent ? '#D4A017' : isDone ? '#16a34a' : '#f3f4f6'
                          }}>
                          {isDone
                            ? <CheckCircle size={12} className="text-white" />
                            : <div className="w-2 h-2 rounded-full bg-gray-300" />}
                        </div>
                        <span className="text-xs font-medium"
                          style={{
                            color: isCurrent ? '#D4A017' : isDone ? '#16a34a' : '#9ca3af'
                          }}>
                          {s}
                        </span>
                      </div>
                    )
                  })}
                  {['Rejected','Expired','Archived'].includes(contract?.status) && (
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-red-100 flex items-center justify-center">
                        <XCircle size={12} className="text-red-500" />
                      </div>
                      <span className="text-xs font-medium text-red-500">{contract?.status}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Key dates */}
              <div className="rounded-2xl p-5" style={{ background: '#fffbeb', border: '1px solid #fde68a' }}>
                <h3 className="font-semibold text-sm mb-2 flex items-center gap-2" style={{ color: '#92400e' }}>
                  <Calendar size={14} />
                  Key Dates
                </h3>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span style={{ color: '#D4A017' }}>Start</span>
                    <span className="font-medium" style={{ color: '#92400e' }}>
                      {contract?.startDate
                        ? new Date(contract.startDate).toLocaleDateString('en-PH')
                        : '—'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span style={{ color: '#D4A017' }}>Expiry</span>
                    <span className="font-medium" style={{ color: '#92400e' }}>
                      {contract?.expiryDate
                        ? new Date(contract.expiryDate).toLocaleDateString('en-PH')
                        : '—'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── Tab: Content ──────────────────────────────────── */}
        {activeTab === 'content' && (
          <div className="bg-white rounded-2xl border border-gray-100 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-gray-900">Contract Content</h3>
              {editing && (
                <span className="text-xs px-2 py-1 rounded-full"
                  style={{ background: '#fffbeb', color: '#D4A017' }}>
                  Editing mode
                </span>
              )}
            </div>
            {editing ? (
              <textarea
                value={editForm.content}
                onChange={e => setEditForm({...editForm, content: e.target.value})}
                rows={20}
                className="w-full px-4 py-3 border border-gray-200 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-amber-400 resize-none"
                placeholder="Enter contract content..."
              />
            ) : (
              <div className="bg-gray-50 rounded-xl p-6 min-h-64">
                {contract?.content ? (
                  <pre className="text-sm text-gray-700 whitespace-pre-wrap font-sans leading-relaxed">
                    {contract.content}
                  </pre>
                ) : (
                  <p className="text-gray-400 text-sm text-center py-8">
                    No content added yet.
                    {canEdit && (
                      <button onClick={() => setEditing(true)}
                        className="ml-1 font-medium" style={{ color: '#D4A017' }}>
                        Add content
                      </button>
                    )}
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {/* ── Tab: Versions ─────────────────────────────────── */}
        {activeTab === 'versions' && (
          <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h3 className="font-semibold text-gray-900">Version History</h3>
              <p className="text-xs text-gray-400 mt-0.5">
                Every edit creates a new version automatically
              </p>
            </div>
            {versions.length === 0 ? (
              <div className="py-12 text-center text-gray-400">
                <History size={32} className="mx-auto mb-2 opacity-20" />
                <p className="text-sm">No versions yet</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-50">
                {[...versions].reverse().map((v, i) => (
                  <div key={v.versionId} className="px-6 py-4 flex items-start gap-4">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold text-white`}
                      style={{ background: i === 0 ? '#D4A017' : '#e5e7eb', color: i === 0 ? 'white' : '#6b7280' }}>
                      v{v.versionNumber}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900">
                        {v.changeNote || `Version ${v.versionNumber}`}
                      </p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        By {v.editedByFullName} · {new Date(v.createdAt).toLocaleString('en-PH')}
                      </p>
                    </div>
                    {i === 0 && (
                      <span className="text-xs px-2 py-0.5 rounded-full font-medium"
                        style={{ background: '#fffbeb', color: '#D4A017' }}>
                        Latest
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── Tab: Compliance ───────────────────────────────── */}
        {activeTab === 'compliance' && (
          <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-gray-900">Compliance Flags</h3>
                <p className="text-xs text-gray-400 mt-0.5">Issues flagged on this contract</p>
              </div>
              <button
                onClick={() => navigate('/compliance')}
                className="text-xs font-semibold"
                style={{ color: '#D4A017' }}>
                Manage all flags →
              </button>
            </div>
            {flags.length === 0 ? (
              <div className="py-12 text-center text-gray-400">
                <Shield size={32} className="mx-auto mb-2 opacity-20" />
                <p className="text-sm">No compliance flags</p>
                <p className="text-xs mt-1">This contract has no outstanding compliance issues</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-50">
                {flags.map(flag => (
                  <div key={flag.flagId} className="px-6 py-4 flex items-start gap-3">
                    <div className={`mt-0.5 flex-shrink-0 ${flag.isResolved ? 'text-green-500' : 'text-orange-500'}`}>
                      {flag.isResolved
                        ? <CheckCircle size={16} />
                        : <AlertTriangle size={16} />}
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-gray-500 mb-0.5">{flag.flagType}</p>
                      <p className="text-sm text-gray-700">{flag.description}</p>
                      <p className="text-xs text-gray-400 mt-1">
                        By {flag.flaggedByName} · {new Date(flag.createdAt).toLocaleDateString('en-PH')}
                        {flag.isResolved && <span className="text-green-600 ml-2">· Resolved</span>}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* ── Submit for Review Modal ────────────────────────── */}
      {showSubmitModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
            <h2 className="text-lg font-bold text-gray-900 mb-1">Submit for Lawyer Review</h2>
            <p className="text-sm text-gray-500 mb-4">
              Select which lawyer should review this contract.
            </p>

            {lawyers.length === 0 ? (
              <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg mb-4">
                No lawyers found in your firm. Ask an Admin to add lawyers first.
              </div>
            ) : (
              <select
                value={selectedLawyer}
                onChange={e => setSelectedLawyer(e.target.value)}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 mb-4">
                <option value="">Select a lawyer...</option>
                {lawyers.map(l => (
                  <option key={l.userId} value={l.userId}>{l.fullName}</option>
                ))}
              </select>
            )}

            <div className="flex gap-3">
              <button
                onClick={() => { setShowSubmitModal(false); setSelectedLawyer('') }}
                className="flex-1 border border-gray-200 text-gray-600 py-2.5 rounded-xl text-sm font-medium hover:bg-gray-50">
                Cancel
              </button>
              <button
                onClick={handleSubmitForApproval}
                disabled={submitting || !selectedLawyer}
                className="flex-1 text-white py-2.5 rounded-xl text-sm font-bold disabled:opacity-50"
                style={{ background: '#D4A017' }}>
                {submitting ? 'Submitting...' : 'Submit to Lawyer'}
              </button>
            </div>
          </div>
        </div>
      )}
      {showRenewModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
            <h2 className="text-lg font-bold text-gray-900 mb-1">Renew Contract</h2>
            <p className="text-sm text-gray-500 mb-4">
              A new Draft contract will be created based on this expired contract with the same content and parties.
            </p>
            <div className="space-y-3 mb-4">
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                  New Start Date
                </label>
                <input
                  type="date"
                  value={renewForm.newStartDate}
                  onChange={e => setRenewForm({...renewForm, newStartDate: e.target.value})}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                  New Expiry Date
                </label>
                <input
                  type="date"
                  value={renewForm.newExpiryDate}
                  onChange={e => setRenewForm({...renewForm, newExpiryDate: e.target.value})}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2"
                />
              </div>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setShowRenewModal(false)}
                className="flex-1 border border-gray-200 text-gray-600 py-2.5 rounded-xl text-sm font-medium hover:bg-gray-50">
                Cancel
              </button>
              <button
                onClick={handleRenew}
                disabled={submitting}
                className="flex-1 text-white py-2.5 rounded-xl text-sm font-bold disabled:opacity-50"
                style={{ background: '#16a34a' }}>
                {submitting ? 'Renewing...' : 'Create Renewed Contract'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}