import { useState, useEffect } from 'react'
import { Search, Shield, ChevronRight } from 'lucide-react'
import api from '../../api/axios'
import Sidebar from '../../components/Sidebar'

const ACTION_COLORS = {
  Created:       'text-green-700 font-medium',
  Updated:       'text-blue-600 font-medium',
  Deleted:       'text-red-600 font-medium',
  Submitted:     'text-purple-700 font-medium',
  Approved:      'text-green-700 font-medium',
  Rejected:      'text-red-600 font-medium',
  StatusChanged: 'text-yellow-700 font-medium',
  Login:         'text-gray-600 font-medium',
}

const ACTION_BADGE_COLORS = {
  Created:       'bg-green-100 text-green-700',
  Updated:       'bg-blue-100 text-blue-600',
  Deleted:       'bg-red-100 text-red-600',
  Submitted:     'bg-purple-100 text-purple-700',
  Approved:      'bg-green-100 text-green-700',
  Rejected:      'bg-red-100 text-red-600',
  StatusChanged: 'bg-yellow-100 text-yellow-700',
  Login:         'bg-gray-100 text-gray-600',
}

export default function AuditLogs() {
  const [logs, setLogs]     = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  useEffect(() => {
    async function fetchLogs() {
      try {
        const { data } = await api.get('/auditlogs')
        setLogs(data)
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }
    fetchLogs()
  }, [])

  const filtered = logs.filter(l =>
    l.action?.toLowerCase().includes(search.toLowerCase()) ||
    l.entityType?.toLowerCase().includes(search.toLowerCase()) ||
    l.entityId?.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar active="Audit Logs" />
      <main className="md:ml-64 pt-16 md:pt-0 p-4 sm:p-6 lg:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-3">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Audit Logs</h1>
            <p className="text-gray-500 text-sm mt-1">
              Complete activity history for your firm
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs text-gray-400 bg-gray-100 px-3 py-2 rounded-lg w-fit">
            <Shield size={14} />
            Immutable log — entries cannot be modified
          </div>
        </div>

        <div className="relative mb-4">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by action, entity type..."
            className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
          />
        </div>

        {/* Desktop table (hidden on mobile) */}
        <div className="hidden sm:block bg-white rounded-2xl border border-gray-100 overflow-hidden">
          <div className="grid grid-cols-12 gap-4 px-6 py-3 bg-gray-50 border-b border-gray-100 text-xs font-medium text-gray-500 uppercase tracking-wide">
            <div className="col-span-2">Action</div>
            <div className="col-span-2">Entity</div>
            <div className="col-span-3">Old Value</div>
            <div className="col-span-3">New Value</div>
            <div className="col-span-2">Timestamp</div>
          </div>

          {loading ? (
            <div className="p-8 space-y-3">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="animate-pulse flex gap-4">
                  <div className="bg-gray-100 rounded h-4 w-20" />
                  <div className="bg-gray-100 rounded h-4 w-24" />
                  <div className="bg-gray-100 rounded h-4 flex-1" />
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-16 text-center text-gray-400">
              <Shield size={40} className="mx-auto mb-3 opacity-20" />
              <p className="text-sm">No audit logs found</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-50">
              {filtered.map(log => (
                <div key={log.logId} className="grid grid-cols-12 gap-4 px-6 py-3 items-center text-sm hover:bg-gray-50">
                  <div className="col-span-2">
                    <span className={`text-xs px-2 py-1 rounded-full font-medium ${ACTION_BADGE_COLORS[log.action] ?? 'bg-gray-100 text-gray-600'}`}>
                      {log.action}
                    </span>
                  </div>
                  <div className="col-span-2">
                    <p className="text-xs font-medium text-gray-700">{log.entityType}</p>
                    <p className="text-xs text-gray-400 truncate">{log.entityId?.slice(0, 8)}...</p>
                  </div>
                  <div className="col-span-3">
                    <p className="text-xs text-gray-500 truncate">{log.oldValue || '—'}</p>
                  </div>
                  <div className="col-span-3">
                    <p className="text-xs text-gray-700 truncate">{log.newValue || '—'}</p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-xs text-gray-500">
                      {new Date(log.createdAt).toLocaleDateString('en-PH')}
                    </p>
                    <p className="text-xs text-gray-400">
                      {new Date(log.createdAt).toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Mobile cards (hidden on desktop) */}
        <div className="sm:hidden space-y-3">
          {loading ? (
            [...Array(6)].map((_, i) => (
              <div key={i} className="animate-pulse bg-white rounded-2xl border border-gray-100 p-4 h-24" />
            ))
          ) : filtered.length === 0 ? (
            <div className="bg-white rounded-2xl border border-gray-100 py-12 text-center text-gray-400">
              <Shield size={36} className="mx-auto mb-2 opacity-20" />
              <p className="text-sm">No audit logs found</p>
            </div>
          ) : (
            filtered.map(log => (
              <div key={log.logId} className="bg-white rounded-2xl border border-gray-100 p-4">
                {/* Header: Action and Entity */}
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <span className={`text-xs px-2 py-1 rounded-full font-medium ${ACTION_BADGE_COLORS[log.action] ?? 'bg-gray-100 text-gray-600'}`}>
                      {log.action}
                    </span>
                    <p className="text-xs text-gray-400 mt-1">
                      {log.entityType} · {log.entityId?.slice(0, 10)}...
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-gray-500">
                      {new Date(log.createdAt).toLocaleDateString('en-PH')}
                    </p>
                    <p className="text-xs text-gray-400">
                      {new Date(log.createdAt).toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>

                {/* Changes */}
                <div className="space-y-2 pt-2 border-t border-gray-50">
                  {(log.oldValue || log.newValue) ? (
                    <>
                      <div className="flex items-start gap-2">
                        <span className="text-xs font-medium text-gray-400 w-16 flex-shrink-0">From:</span>
                        <p className="text-xs text-gray-500 break-words flex-1">{log.oldValue || '—'}</p>
                      </div>
                      <div className="flex items-start gap-2">
                        <span className="text-xs font-medium text-gray-400 w-16 flex-shrink-0">To:</span>
                        <p className="text-xs text-gray-700 break-words flex-1">{log.newValue || '—'}</p>
                      </div>
                    </>
                  ) : (
                    <p className="text-xs text-gray-400 text-center py-1">No value changes recorded</p>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </main>
    </div>
  )
}