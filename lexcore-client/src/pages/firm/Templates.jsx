import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  FileText, Plus, Trash2, Edit2,
  ChevronRight, X, Save, GripVertical
} from 'lucide-react'
import api from '../../api/axios'
import Sidebar from '../../components/Sidebar'
import { useAuth } from '../../contexts/AuthContext'

const CONTRACT_TYPES = ['NDA','Employment','Lease','Service','MOA','Retainer','Other']

function ClauseEditor({ clauses, onChange }) {
  function addClause() {
    onChange([...clauses, { clauseTitle: '', clauseBody: '', isOptional: false }])
  }

  function updateClause(i, field, value) {
    const updated = clauses.map((c, idx) => idx === i ? { ...c, [field]: value } : c)
    onChange(updated)
  }

  function removeClause(i) {
    onChange(clauses.filter((_, idx) => idx !== i))
  }

  return (
    <div className="space-y-3">
      {clauses.map((clause, i) => (
        <div key={i} className="border border-gray-200 rounded-xl p-4 bg-gray-50 relative">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <GripVertical size={14} className="text-gray-300" />
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                Clause {i + 1}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-1.5 text-xs text-gray-500 cursor-pointer">
                <input
                  type="checkbox"
                  checked={clause.isOptional}
                  onChange={e => updateClause(i, 'isOptional', e.target.checked)}
                  className="rounded"
                />
                Optional
              </label>
              <button onClick={() => removeClause(i)}
                className="text-gray-400 hover:text-red-500 transition-colors">
                <X size={14} />
              </button>
            </div>
          </div>
          <input
            value={clause.clauseTitle}
            onChange={e => updateClause(i, 'clauseTitle', e.target.value)}
            placeholder="Clause title (e.g. Confidentiality)"
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 mb-2 focus:ring-amber-400"
          />
          <textarea
            value={clause.clauseBody}
            onChange={e => updateClause(i, 'clauseBody', e.target.value)}
            placeholder="Clause content..."
            rows={3}
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 resize-none focus:ring-amber-400"
          />
        </div>
      ))}
      <button
        onClick={addClause}
        type="button"
        className="w-full py-2.5 border-2 border-dashed border-gray-200 rounded-xl text-sm text-gray-400 hover:border-amber-400 hover:text-amber-600 transition-colors flex items-center justify-center gap-2">
        <Plus size={15} />
        Add Clause
      </button>
    </div>
  )
}

function TemplateModal({ template, onClose, onSaved }) {
  const [form, setForm] = useState({
    title:          template?.title ?? '',
    contractType:   template?.contractType ?? 'NDA',
    defaultContent: template?.defaultContent ?? '',
    clauses:        template?.clauses?.map(c => ({
      clauseTitle: c.clauseTitle,
      clauseBody:  c.clauseBody,
      isOptional:  c.isOptional
    })) ?? []
  })
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      if (template?.templateId) {
        await api.put(`/contracttemplates/${template.templateId}`, form)
      } else {
        await api.post('/contracttemplates', form)
      }
      onSaved()
      onClose()
    } catch (err) {
      setError(err.response?.data?.message ?? 'Failed to save template.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center z-50 px-0 sm:px-4">
      <div className="bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl w-full sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 sticky top-0 bg-white z-10">
          <h2 className="text-lg font-bold text-gray-900">
            {template ? 'Edit Template' : 'New Template'}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">&times;</button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                Template Title
              </label>
              <input
                value={form.title}
                onChange={e => setForm({...form, title: e.target.value})}
                required
                placeholder="e.g. Standard NDA Template"
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                Contract Type
              </label>
              <select
                value={form.contractType}
                onChange={e => setForm({...form, contractType: e.target.value})}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-400">
                {CONTRACT_TYPES.map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
              Default Content
              <span className="normal-case font-normal text-gray-400 ml-1">(optional — shown when contract is created)</span>
            </label>
            <textarea
              value={form.defaultContent}
              onChange={e => setForm({...form, defaultContent: e.target.value})}
              rows={4}
              placeholder="Enter default contract text..."
              className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 resize-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
              Clauses
              <span className="normal-case font-normal text-gray-400 ml-1">(optional)</span>
            </label>
            <ClauseEditor
              clauses={form.clauses}
              onChange={clauses => setForm({...form, clauses})}
            />
          </div>

          <div className="flex gap-3 pt-2 sticky bottom-0 bg-white pb-1">
            <button type="button" onClick={onClose}
              className="flex-1 border border-gray-200 text-gray-600 py-2.5 rounded-xl text-sm font-medium hover:bg-gray-50">
              Cancel
            </button>
            <button type="submit" disabled={loading}
              className="flex-1 py-2.5 rounded-xl text-sm font-bold text-white disabled:opacity-50 flex items-center justify-center gap-2 bg-amber-600 hover:bg-amber-700">
              <Save size={15} />
              {loading ? 'Saving...' : 'Save Template'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function TemplateDetailModal({ template, onClose, onUse }) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center z-50 px-0 sm:px-4">
      <div className="bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl w-full sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div>
            <h2 className="text-lg font-bold text-gray-900">{template.title}</h2>
            <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-md">
              {template.contractType}
            </span>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">&times;</button>
        </div>

        <div className="p-6 space-y-5">
          {template.defaultContent && (
            <div>
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Default Content</h3>
              <div className="bg-gray-50 rounded-xl p-4 text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">
                {template.defaultContent}
              </div>
            </div>
          )}

          {template.clauses?.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
                Clauses ({template.clauses.length})
              </h3>
              <div className="space-y-3">
                {template.clauses.map((c, i) => (
                  <div key={c.clauseId} className="border border-gray-100 rounded-xl p-4">
                    <div className="flex items-center justify-between mb-1">
                      <p className="text-sm font-semibold text-gray-900">{c.clauseTitle}</p>
                      {c.isOptional && (
                        <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">
                          Optional
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-500 leading-relaxed">{c.clauseBody}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button onClick={onClose}
              className="flex-1 border border-gray-200 text-gray-600 py-2.5 rounded-xl text-sm font-medium hover:bg-gray-50">
              Close
            </button>
            <button onClick={() => onUse(template)}
              className="flex-1 py-2.5 rounded-xl text-sm font-bold text-white flex items-center justify-center gap-2 bg-amber-600 hover:bg-amber-700">
              <FileText size={15} />
              Use This Template
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function Templates() {
  const { user }    = useAuth()
  const navigate    = useNavigate()
  const [templates, setTemplates]   = useState([])
  const [loading, setLoading]       = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [editing, setEditing]       = useState(null)
  const [viewing, setViewing]       = useState(null)

  useEffect(() => { fetchTemplates() }, [])

  async function fetchTemplates() {
    try {
      const { data } = await api.get('/contracttemplates')
      setTemplates(data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('Archive this template? It will no longer be available for new contracts.')) return
    try {
      await api.delete(`/contracttemplates/${id}`)
      setTemplates(prev => prev.filter(t => t.templateId !== id))
    } catch (err) {
      alert(err.response?.data?.message ?? 'Failed to delete template.')
    }
  }

  async function handleViewFull(template) {
    try {
      const { data } = await api.get(`/contracttemplates/${template.templateId}`)
      setViewing(data)
    } catch (err) {
      console.error(err)
    }
  }

  function handleUseTemplate(template) {
    setViewing(null)
    navigate('/contracts', { state: { useTemplate: template } })
  }

  const canCreate = user?.role === 'Admin' || user?.role === 'Lawyer'

  return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar active="Templates" />
      <main className="md:ml-64 pt-16 md:pt-0 p-4 sm:p-6 lg:p-8">
        <div className="flex items-start sm:items-center justify-between mb-6 gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Contract Templates</h1>
            <p className="text-gray-500 text-sm mt-1">
              Reusable contract formats for your firm
            </p>
          </div>
          {canCreate && (
            <button
              onClick={() => setShowCreate(true)}
              className="flex items-center gap-2 bg-amber-600 text-white px-4 sm:px-5 py-2.5 rounded-xl text-sm font-semibold hover:bg-amber-700 transition-colors flex-shrink-0">
              <Plus size={16} />
              <span className="hidden sm:inline">New Template</span>
              <span className="sm:hidden">Add</span>
            </button>
          )}
        </div>

        {/* Desktop grid (hidden on mobile) */}
        <div className="hidden sm:grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {loading ? (
            [...Array(3)].map((_, i) => (
              <div key={i} className="animate-pulse bg-white rounded-2xl border border-gray-100 p-6 h-48" />
            ))
          ) : templates.length === 0 ? (
            <div className="col-span-full bg-white rounded-2xl border border-gray-100 py-20 text-center text-gray-400">
              <FileText size={48} className="mx-auto mb-3 opacity-20" />
              <p className="text-sm font-medium">No templates yet</p>
              <p className="text-xs mt-1">Create your first template to speed up contract drafting</p>
              {canCreate && (
                <button
                  onClick={() => setShowCreate(true)}
                  className="mt-4 text-sm font-semibold text-amber-600 hover:text-amber-700">
                  Create template
                </button>
              )}
            </div>
          ) : (
            templates.map(t => (
              <div key={t.templateId}
                className="bg-white rounded-2xl border border-gray-100 p-5 hover:border-amber-300 hover:shadow-md transition-all flex flex-col">
                <div className="flex items-start justify-between mb-3">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 bg-amber-50">
                    <FileText size={18} className="text-amber-600" />
                  </div>
                  <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-md">
                    {t.contractType}
                  </span>
                </div>

                <h3 className="text-sm font-semibold text-gray-900 mb-1">{t.title}</h3>
                <p className="text-xs text-gray-400 mb-3">
                  {t.clauseCount} clause{t.clauseCount !== 1 ? 's' : ''} · by {t.createdByName}
                </p>

                <div className="flex items-center gap-2 mt-auto pt-3 border-t border-gray-50">
                  <button
                    onClick={() => handleViewFull(t)}
                    className="flex-1 flex items-center justify-center gap-1 py-2 rounded-lg text-xs font-medium text-gray-600 hover:bg-gray-50 transition-colors">
                    <ChevronRight size={13} />
                    View
                  </button>
                  {canCreate && (
                    <button
                      onClick={async () => {
                        const { data } = await api.get(`/contracttemplates/${t.templateId}`)
                        setEditing(data)
                      }}
                      className="flex items-center justify-center p-2 rounded-lg text-gray-400 hover:text-blue-500 hover:bg-blue-50 transition-colors">
                      <Edit2 size={14} />
                    </button>
                  )}
                  {user?.role === 'Admin' && (
                    <button
                      onClick={() => handleDelete(t.templateId)}
                      className="flex items-center justify-center p-2 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors">
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Mobile cards (hidden on desktop) */}
        <div className="sm:hidden space-y-3">
          {loading ? (
            [...Array(3)].map((_, i) => (
              <div key={i} className="animate-pulse bg-white rounded-2xl border border-gray-100 p-4 h-28" />
            ))
          ) : templates.length === 0 ? (
            <div className="bg-white rounded-2xl border border-gray-100 py-12 text-center text-gray-400">
              <FileText size={36} className="mx-auto mb-2 opacity-20" />
              <p className="text-sm font-medium">No templates yet</p>
              {canCreate && (
                <button
                  onClick={() => setShowCreate(true)}
                  className="mt-3 text-sm font-semibold text-amber-600">
                  Create template
                </button>
              )}
            </div>
          ) : (
            templates.map(t => (
              <div key={t.templateId}
                className="bg-white rounded-2xl border border-gray-100 p-4">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-amber-50">
                      <FileText size={14} className="text-amber-600" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-gray-900">{t.title}</h3>
                      <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-md">
                        {t.contractType}
                      </span>
                    </div>
                  </div>
                  <p className="text-xs text-gray-400">
                    {t.clauseCount} clause{t.clauseCount !== 1 ? 's' : ''}
                  </p>
                </div>
                
                <p className="text-xs text-gray-400 mb-3">by {t.createdByName}</p>

                <div className="flex items-center gap-2 pt-2 border-t border-gray-50">
                  <button
                    onClick={() => handleViewFull(t)}
                    className="flex-1 flex items-center justify-center gap-1 py-2 rounded-lg text-xs font-medium text-gray-600 hover:bg-gray-50 transition-colors">
                    <ChevronRight size={13} />
                    View
                  </button>
                  {canCreate && (
                    <button
                      onClick={async () => {
                        const { data } = await api.get(`/contracttemplates/${t.templateId}`)
                        setEditing(data)
                      }}
                      className="flex items-center justify-center p-2 rounded-lg text-gray-400 hover:text-blue-500 hover:bg-blue-50 transition-colors">
                      <Edit2 size={14} />
                    </button>
                  )}
                  {user?.role === 'Admin' && (
                    <button
                      onClick={() => handleDelete(t.templateId)}
                      className="flex items-center justify-center p-2 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors">
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </main>

      {(showCreate || editing) && (
        <TemplateModal
          template={editing}
          onClose={() => { setShowCreate(false); setEditing(null) }}
          onSaved={fetchTemplates}
        />
      )}

      {viewing && (
        <TemplateDetailModal
          template={viewing}
          onClose={() => setViewing(null)}
          onUse={handleUseTemplate}
        />
      )}
    </div>
  )
}