import { useState, useEffect } from 'react'
import { Users, Plus, Search } from 'lucide-react'
import api from '../../api/axios'
import Sidebar from '../../components/Sidebar'
import { useAuth } from '../../contexts/AuthContext'

const ROLE_COLORS = {
  Admin:  'bg-purple-50 text-purple-700',
  Lawyer: 'bg-blue-50 text-blue-600',
  Staff:  'bg-gray-100 text-gray-600',
}

function InviteModal({ onClose, onInvited }) {
  const { user } = useAuth()
  const [form, setForm] = useState({ fullName: '', email: '', password: '', role: 'Lawyer' })
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    try {
      await api.post('/auth/register', { ...form, tenantId: user.tenantId })
      onInvited()
      onClose()
    } catch (err) {
      setError(err.response?.data?.message ?? 'Failed to add user.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center z-50 px-0 sm:px-4">
      <div className="bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl w-full sm:max-w-md">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="text-lg font-bold text-gray-900">Add User</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">&times;</button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg">{error}</div>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
            <input value={form.fullName} onChange={e => setForm({...form, fullName: e.target.value})}
              required placeholder="Atty. Juan Dela Cruz"
              className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-400" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})}
              required placeholder="juan@yourfirm.com"
              className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-400" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
            <input type="password" value={form.password} onChange={e => setForm({...form, password: e.target.value})}
              required placeholder="••••••••"
              className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-400" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
            <select value={form.role} onChange={e => setForm({...form, role: e.target.value})}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-400">
              <option>Admin</option>
              <option>Lawyer</option>
              <option>Staff</option>
            </select>
          </div>
          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose}
              className="flex-1 border border-gray-200 text-gray-600 py-2.5 rounded-lg text-sm font-medium hover:bg-gray-50">
              Cancel
            </button>
            <button type="submit" disabled={loading}
              className="flex-1 bg-amber-600 text-white py-2.5 rounded-lg text-sm font-semibold hover:bg-amber-700 disabled:opacity-50">
              {loading ? 'Adding...' : 'Add User'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function UserManagement() {
  const [users, setUsers]         = useState([])
  const [loading, setLoading]     = useState(true)
  const [search, setSearch]       = useState('')
  const [showModal, setShowModal] = useState(false)

  useEffect(() => { fetchUsers() }, [])

  async function fetchUsers() {
    try {
      const { data } = await api.get('/users')
      setUsers(data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  async function handleToggleStatus(user) {
    const action = user.isActive ? 'deactivate' : 'activate'
    const confirmMsg = user.isActive
      ? `Deactivate ${user.fullName}? They will lose access to the system.`
      : `Reactivate ${user.fullName}? They will regain access to the system.`
    if (!window.confirm(confirmMsg)) return
    try {
      await api.patch(`/users/${user.userId}/${action}`)
      setUsers(prev => prev.map(u =>
        u.userId === user.userId ? { ...u, isActive: !u.isActive } : u
      ))
    } catch (err) {
      alert(err.response?.data?.message ?? `Failed to ${action} user.`)
    }
  }

  const filtered = users.filter(u =>
    u.fullName.toLowerCase().includes(search.toLowerCase()) ||
    u.email.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar active="Users" />
      <main className="md:ml-64 pt-16 md:pt-0 p-4 sm:p-6 lg:p-8">

        <div className="flex items-start sm:items-center justify-between mb-6 gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Users</h1>
            <p className="text-gray-500 text-sm mt-1">Manage your firm's team members</p>
          </div>
          <button onClick={() => setShowModal(true)}
            className="flex items-center gap-2 bg-amber-600 text-white px-4 sm:px-5 py-2.5 rounded-xl text-sm font-semibold hover:bg-amber-700 transition-colors flex-shrink-0">
            <Plus size={16} />
            <span className="hidden sm:inline">Add User</span>
            <span className="sm:hidden">Add</span>
          </button>
        </div>

        <div className="relative mb-4">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input type="text" value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search by name or email..."
            className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 bg-white" />
        </div>

        {/* ── Desktop table (hidden on mobile) ── */}
        <div className="hidden sm:block bg-white rounded-2xl border border-gray-100 overflow-hidden">
          <div className="grid grid-cols-12 gap-4 px-6 py-3 bg-gray-50 border-b border-gray-100
            text-xs font-medium text-gray-500 uppercase tracking-wide">
            <div className="col-span-3">Name</div>
            <div className="col-span-4">Email</div>
            <div className="col-span-2">Role</div>
            <div className="col-span-2">Status</div>
            <div className="col-span-1">Action</div>
          </div>

          {loading ? (
            <div className="p-8 space-y-4">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="animate-pulse flex gap-4">
                  <div className="bg-gray-100 rounded h-4 flex-1" />
                  <div className="bg-gray-100 rounded h-4 flex-1" />
                  <div className="bg-gray-100 rounded h-4 w-20" />
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-16 text-center text-gray-400">
              <Users size={40} className="mx-auto mb-3 opacity-20" />
              <p className="text-sm">No users found</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-50">
              {filtered.map(u => (
                <div key={u.userId} className="grid grid-cols-12 gap-4 px-6 py-4 items-center hover:bg-gray-50">
                  <div className="col-span-3">
                    <p className="text-sm font-medium text-gray-900">{u.fullName}</p>
                  </div>
                  <div className="col-span-4">
                    <p className="text-sm text-gray-500 truncate">{u.email}</p>
                  </div>
                  <div className="col-span-2">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${ROLE_COLORS[u.role] ?? 'bg-gray-100 text-gray-600'}`}>
                      {u.role}
                    </span>
                  </div>
                  <div className="col-span-2">
                    <span className={`text-xs font-medium ${u.isActive ? 'text-green-700' : 'text-red-600'}`}>
                      {u.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <div className="col-span-1">
                    <button onClick={() => handleToggleStatus(u)}
                      className={`text-xs font-medium hover:underline ${u.isActive ? 'text-red-500' : 'text-green-600'}`}>
                      {u.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ── Mobile cards (hidden on desktop) ── */}
        <div className="sm:hidden space-y-3">
          {loading ? (
            [...Array(4)].map((_, i) => (
              <div key={i} className="animate-pulse bg-white rounded-2xl border border-gray-100 p-4 h-24" />
            ))
          ) : filtered.length === 0 ? (
            <div className="bg-white rounded-2xl border border-gray-100 py-12 text-center text-gray-400">
              <Users size={36} className="mx-auto mb-2 opacity-20" />
              <p className="text-sm">No users found</p>
            </div>
          ) : (
            filtered.map(u => (
              <div key={u.userId}
                className="bg-white rounded-2xl border border-gray-100 p-4 flex items-center gap-3">
                {/* Avatar */}
                <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 text-sm font-bold"
                  style={{ background: '#fffbeb', color: '#D4A017' }}>
                  {u.fullName.charAt(0)}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-sm font-semibold text-gray-900 truncate">{u.fullName}</p>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium flex-shrink-0 ${ROLE_COLORS[u.role] ?? 'bg-gray-100 text-gray-600'}`}>
                      {u.role}
                    </span>
                  </div>
                  <p className="text-xs text-gray-400 truncate mt-0.5">{u.email}</p>
                  <span className={`text-xs font-medium ${u.isActive ? 'text-green-600' : 'text-red-500'}`}>
                    {u.isActive ? '● Active' : '● Inactive'}
                  </span>
                </div>

                {/* Action */}
                <button onClick={() => handleToggleStatus(u)}
                  className={`flex-shrink-0 text-xs font-semibold px-3 py-1.5 rounded-lg border transition-colors ${
                    u.isActive
                      ? 'border-red-200 text-red-500 hover:bg-red-50'
                      : 'border-green-200 text-green-600 hover:bg-green-50'
                  }`}>
                  {u.isActive ? 'Deactivate' : 'Activate'}
                </button>
              </div>
            ))
          )}
        </div>

      </main>

      {showModal && (
        <InviteModal
          onClose={() => setShowModal(false)}
          onInvited={() => { fetchUsers(); setShowModal(false) }}
        />
      )}
    </div>
  )
}