import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Scale, Building2, Search, Plus, Users, ChevronRight,
  ToggleLeft, ToggleRight, X, AlertCircle, Check,
  Eye, EyeOff, ArrowLeft, UserPlus, LogOut
} from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import api from '../../api/axios'

const PLAN_COLORS = {
  Basic:      'bg-gray-100 text-gray-600',
  Pro:        'bg-blue-100 text-blue-600',
  Enterprise: 'bg-purple-100 text-purple-700',
}

// ── Create Tenant Modal ───────────────────────────────────────
function CreateTenantModal({ onClose, onCreated }) {
  const [form, setForm] = useState({
    name: '', slug: '', contactEmail: '', contactPhone: '',
    address: '', subscriptionPlan: 'Basic',
    adminFullName: '', adminEmail: '', adminPassword: ''
  })
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async e => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const { data } = await api.post('/superadmin/tenants', form)
      onCreated(data)
      onClose()
    } catch (err) {
      setError(err.response?.data?.message ?? 'Failed to create firm.')
    } finally {
      setLoading(false)
    }
  }

  const inputClass = 'w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-400'

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="text-lg font-bold text-gray-900">Register New Firm</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">&times;</button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-xl">
              <AlertCircle size={15} />{error}
            </div>
          )}

          {/* Firm details */}
          <div>
            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Firm Information</p>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="block text-xs font-semibold text-gray-600 mb-1">Firm Name</label>
                <input value={form.name} onChange={e => setForm({...form, name: e.target.value})}
                  required placeholder="e.g. Santos & Partners Law Offices"
                  className={inputClass} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Slug (URL identifier)</label>
                <input value={form.slug} onChange={e => setForm({...form, slug: e.target.value.toLowerCase().replace(/\s+/g, '-')})}
                  required placeholder="santos-partners"
                  className={inputClass} />
                <p className="text-xs text-gray-400 mt-1">Used in the public URL: /firms/santos-partners</p>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Subscription Plan</label>
                <select value={form.subscriptionPlan} onChange={e => setForm({...form, subscriptionPlan: e.target.value})}
                  className={inputClass}>
                  <option value="Basic">Basic</option>
                  <option value="Pro">Pro</option>
                  <option value="Enterprise">Enterprise</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Contact Email</label>
                <input type="email" value={form.contactEmail} onChange={e => setForm({...form, contactEmail: e.target.value})}
                  required placeholder="contact@firmname.com"
                  className={inputClass} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Contact Phone</label>
                <input value={form.contactPhone} onChange={e => setForm({...form, contactPhone: e.target.value})}
                  placeholder="+63 82 123 4567"
                  className={inputClass} />
              </div>
              <div className="col-span-2">
                <label className="block text-xs font-semibold text-gray-600 mb-1">Address</label>
                <input value={form.address} onChange={e => setForm({...form, address: e.target.value})}
                  placeholder="Full office address"
                  className={inputClass} />
              </div>
            </div>
          </div>

          {/* First admin */}
          <div>
            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">First Admin Account</p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Full Name</label>
                <input value={form.adminFullName} onChange={e => setForm({...form, adminFullName: e.target.value})}
                  required placeholder="Atty. Juan dela Cruz"
                  className={inputClass} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Email</label>
                <input type="email" value={form.adminEmail} onChange={e => setForm({...form, adminEmail: e.target.value})}
                  required placeholder="admin@firmname.com"
                  className={inputClass} />
              </div>
              <div className="col-span-2">
                <label className="block text-xs font-semibold text-gray-600 mb-1">Password</label>
                <div className="relative">
                  <input type={showPassword ? 'text' : 'password'}
                    value={form.adminPassword} onChange={e => setForm({...form, adminPassword: e.target.value})}
                    required placeholder="••••••••"
                    className={inputClass + ' pr-10'} />
                  <button type="button" onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                <p className="text-xs text-gray-400 mt-1">Min 10 characters, one uppercase, one number, one special character</p>
              </div>
            </div>
          </div>

          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose}
              className="flex-1 border border-gray-200 text-gray-600 py-2.5 rounded-xl text-sm font-medium hover:bg-gray-50">
              Cancel
            </button>
            <button type="submit" disabled={loading}
              className="flex-1 py-2.5 rounded-xl text-sm font-bold text-white disabled:opacity-50"
              style={{ background: '#D4A017' }}>
              {loading ? 'Creating...' : 'Create Firm & Admin'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── Create User Modal ─────────────────────────────────────────
function CreateUserModal({ tenant, onClose, onCreated }) {
  const [form, setForm] = useState({
    tenantId: tenant.tenantId,
    fullName: '', email: '', password: '', role: 'Lawyer'
  })
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async e => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const { data } = await api.post('/superadmin/users', form)
      onCreated(data)
      onClose()
    } catch (err) {
      setError(err.response?.data?.message ?? 'Failed to create user.')
    } finally {
      setLoading(false)
    }
  }

  const inputClass = 'w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-400'

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div>
            <h2 className="text-lg font-bold text-gray-900">Add User</h2>
            <p className="text-xs text-gray-400 mt-0.5">Adding to: {tenant.name}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">&times;</button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-xl">
              <AlertCircle size={15} />{error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Full Name</label>
            <input value={form.fullName} onChange={e => setForm({...form, fullName: e.target.value})}
              required placeholder="Atty. Maria Santos"
              className={inputClass} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Email</label>
            <input type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})}
              required placeholder="user@firmname.com"
              className={inputClass} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Role</label>
            <select value={form.role} onChange={e => setForm({...form, role: e.target.value})}
              className={inputClass}>
              <option value="Admin">Admin</option>
              <option value="Lawyer">Lawyer</option>
              <option value="Staff">Staff</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Password</label>
            <div className="relative">
              <input type={showPassword ? 'text' : 'password'}
                value={form.password} onChange={e => setForm({...form, password: e.target.value})}
                required placeholder="••••••••"
                className={inputClass + ' pr-10'} />
              <button type="button" onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose}
              className="flex-1 border border-gray-200 text-gray-600 py-2.5 rounded-xl text-sm font-medium hover:bg-gray-50">
              Cancel
            </button>
            <button type="submit" disabled={loading}
              className="flex-1 py-2.5 rounded-xl text-sm font-bold text-white disabled:opacity-50"
              style={{ background: '#D4A017' }}>
              {loading ? 'Creating...' : 'Create User'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── Tenant Detail Panel ───────────────────────────────────────
function TenantDetail({ tenant, onClose, onUserCreated, onToggle }) {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [showCreateUser, setShowCreateUser] = useState(false)
  const [toggling, setToggling] = useState(false)
  const [success, setSuccess] = useState('')

  useEffect(() => {
    api.get(`/superadmin/tenants/${tenant.tenantId}/users`)
      .then(r => setUsers(r.data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [tenant.tenantId])

  async function handleToggle() {
    setToggling(true)
    try {
      const { data } = await api.patch(`/superadmin/tenants/${tenant.tenantId}/toggle`)
      setSuccess(data.message)
      onToggle(tenant.tenantId, data.isActive)
      setTimeout(() => setSuccess(''), 4000)
    } catch { }
    finally { setToggling(false) }
  }

  async function handleDeleteUser(userId, name) {
    if (!window.confirm(`Remove ${name} from this firm?`)) return
    try {
      await api.delete(`/superadmin/users/${userId}`)
      setUsers(prev => prev.filter(u => u.userId !== userId))
    } catch { }
  }

  const ROLE_COLORS = {
    Admin:  'bg-amber-50 text-amber-700',
    Lawyer: 'bg-blue-50 text-blue-700',
    Staff:  'bg-gray-100 text-gray-600',
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center z-50 px-0 sm:px-4">
      <div className="bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl w-full sm:max-w-2xl max-h-[85vh] flex flex-col">
        {/* Header */}
        <div className="flex items-start justify-between px-6 py-4 border-b border-gray-100 flex-shrink-0">
          <div>
            <h2 className="text-lg font-bold text-gray-900">{tenant.name}</h2>
            <p className="text-xs text-gray-400 mt-0.5">/{tenant.slug} · {tenant.contactEmail}</p>
            <p className="text-xs text-gray-400 mt-0.5">
              Firm Code: <span className="font-mono font-bold tracking-widest" style={{ color: '#D4A017' }}>
                {tenant.firmCode}
              </span>
            </p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl leading-none mt-1">&times;</button>
        </div>

        <div className="overflow-y-auto flex-1 p-6 space-y-5">
          {success && (
            <div className="flex items-center gap-2 bg-green-50 border border-green-200 text-green-700 text-sm px-4 py-3 rounded-xl">
              <Check size={15} />{success}
            </div>
          )}

          {/* Firm status + toggle */}
          <div className="flex items-center justify-between p-4 rounded-xl"
            style={{ background: '#f8f7f4' }}>
            <div>
              <p className="text-sm font-semibold text-gray-900">Firm Status</p>
              <p className="text-xs text-gray-500 mt-0.5">
                {tenant.isActive
                  ? 'Active — all users can log in'
                  : 'Inactive — all users are locked out'}
              </p>
            </div>
            <button onClick={handleToggle} disabled={toggling}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-colors disabled:opacity-50 ${
                tenant.isActive
                  ? 'bg-red-50 text-red-600 hover:bg-red-100'
                  : 'bg-green-50 text-green-600 hover:bg-green-100'
              }`}>
              {tenant.isActive
                ? <><ToggleRight size={16} />Deactivate</>
                : <><ToggleLeft size={16} />Activate</>}
            </button>
          </div>

          {/* Users list */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-semibold text-gray-900">
                Users ({users.length})
              </p>
              <button onClick={() => setShowCreateUser(true)}
                className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg text-white"
                style={{ background: '#D4A017' }}>
                <UserPlus size={13} />
                Add User
              </button>
            </div>

            {loading ? (
              <div className="space-y-2">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="animate-pulse h-12 bg-gray-100 rounded-xl" />
                ))}
              </div>
            ) : users.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-6">No users found</p>
            ) : (
              <div className="space-y-2">
                {users.map(u => (
                  <div key={u.userId}
                    className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center text-xs font-bold text-amber-700">
                        {u.fullName.charAt(0)}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-900">{u.fullName}</p>
                        <p className="text-xs text-gray-400">{u.email}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${ROLE_COLORS[u.role] ?? 'bg-gray-100 text-gray-600'}`}>
                        {u.role}
                      </span>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${u.isActive ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-500'}`}>
                        {u.isActive ? 'Active' : 'Inactive'}
                      </span>
                      <button onClick={() => handleDeleteUser(u.userId, u.fullName)}
                        className="text-gray-300 hover:text-red-400 transition-colors ml-1">
                        <X size={15} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {showCreateUser && (
        <CreateUserModal
          tenant={tenant}
          onClose={() => setShowCreateUser(false)}
          onCreated={newUser => {
            setUsers(prev => [...prev, newUser])
            setShowCreateUser(false)
          }}
        />
      )}
    </div>
  )
}

// ── Main Page ─────────────────────────────────────────────────
export default function TenantManagement() {
  const { logout } = useAuth()
  const [tenants, setTenants]           = useState([])
  const [loading, setLoading]           = useState(true)
  const [search, setSearch]             = useState('')
  const [showCreate, setShowCreate]     = useState(false)
  const [selectedTenant, setSelected]   = useState(null)
  const [success, setSuccess]           = useState('')

  useEffect(() => {
    api.get('/superadmin/tenants')
      .then(r => setTenants(r.data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const filtered = tenants.filter(t =>
    t.name.toLowerCase().includes(search.toLowerCase()) ||
    t.contactEmail.toLowerCase().includes(search.toLowerCase())
  )

  function handleTenantCreated(data) {
    setSuccess(`Firm "${data.name}" created successfully.`)
    setTimeout(() => setSuccess(''), 5000)
    // Refresh list
    api.get('/superadmin/tenants').then(r => setTenants(r.data)).catch(() => {})
  }

  function handleToggle(tenantId, isActive) {
    setTenants(prev => prev.map(t =>
      t.tenantId === tenantId ? { ...t, isActive } : t
    ))
    if (selectedTenant?.tenantId === tenantId)
      setSelected(prev => ({ ...prev, isActive }))
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navbar */}
      <nav style={{ background: '#1a1a2e' }}>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Scale style={{ color: '#D4A017' }} size={22} />
            <span className="text-lg font-bold">
              <span className="text-gray-400">Lex</span>
              <span style={{ color: '#D4A017' }}>Core</span>
            </span>
            <span className="text-xs px-2 py-0.5 rounded-full font-semibold"
              style={{ background: 'rgba(212,160,23,0.2)', color: '#D4A017' }}>
              Super Admin
            </span>
          </div>
          <button onClick={logout}
            className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg transition-colors"
            style={{ color: 'rgba(255,255,255,0.4)', background: 'rgba(255,255,255,0.05)' }}
            onMouseEnter={e => { e.currentTarget.style.color = '#fca5a5'; e.currentTarget.style.background = 'rgba(239,68,68,0.1)' }}
            onMouseLeave={e => { e.currentTarget.style.color = 'rgba(255,255,255,0.4)'; e.currentTarget.style.background = 'rgba(255,255,255,0.05)' }}>
            <LogOut size={14} />
            Sign out
          </button>
        </div>
      </nav>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest mb-0.5"
              style={{ color: '#D4A017' }}>Platform Management</p>
            <h1 className="text-2xl font-bold text-gray-900">Tenant Management</h1>
            <p className="text-gray-500 text-sm mt-1">
              {tenants.length} law firm{tenants.length !== 1 ? 's' : ''} registered on LexCore
            </p>
          </div>
          <button onClick={() => setShowCreate(true)}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white self-start sm:self-auto"
            style={{ background: '#D4A017' }}>
            <Plus size={16} />
            Register New Firm
          </button>
        </div>

        {success && (
          <div className="flex items-center gap-2 bg-green-50 border border-green-200 text-green-700 text-sm px-4 py-3 rounded-xl mb-4">
            <Check size={15} />{success}
          </div>
        )}

        {/* Search */}
        <div className="relative mb-4">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input type="text" value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search by firm name or email..."
            className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 bg-white" />
        </div>

        {/* Stats strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          {[
            { label: 'Total Firms',  value: tenants.length,                             color: '#1a1a2e' },
            { label: 'Active',       value: tenants.filter(t => t.isActive).length,     color: '#16a34a' },
            { label: 'Inactive',     value: tenants.filter(t => !t.isActive).length,    color: '#dc2626' },
            { label: 'Total Users',  value: tenants.reduce((s, t) => s + (t.userCount ?? 0), 0), color: '#D4A017' },
          ].map(stat => (
            <div key={stat.label} className="bg-white rounded-xl p-4 border border-gray-100">
              <p className="text-2xl font-bold" style={{ color: stat.color }}>{stat.value}</p>
              <p className="text-xs text-gray-500 mt-0.5">{stat.label}</p>
            </div>
          ))}
        </div>

        {/* Table */}
        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
          <div className="hidden sm:grid grid-cols-12 gap-4 px-6 py-3 bg-gray-50 border-b border-gray-100
            text-xs font-medium text-gray-500 uppercase tracking-wide">
            <div className="col-span-4">Firm Name</div>
            <div className="col-span-3">Contact</div>
            <div className="col-span-2">Plan</div>
            <div className="col-span-1">Users</div>
            <div className="col-span-1">Status</div>
            <div className="col-span-1"></div>
          </div>

          {loading ? (
            <div className="p-8 space-y-3">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="animate-pulse h-14 bg-gray-100 rounded-xl" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-16 text-center text-gray-400">
              <Building2 size={40} className="mx-auto mb-3 opacity-20" />
              <p className="text-sm">No firms found</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-50">
              {filtered.map(t => (
                <button key={t.tenantId}
                  onClick={() => setSelected(t)}
                  className="w-full text-left hover:bg-gray-50 transition-colors">
                  {/* Desktop row */}
                  <div className="hidden sm:grid grid-cols-12 gap-4 px-6 py-4 items-center">
                    <div className="col-span-4">
                      <p className="text-sm font-semibold text-gray-900">{t.name}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <p className="text-xs text-gray-400">/{t.slug}</p>
                        <span className="text-xs font-mono font-bold px-1.5 py-0.5 rounded"
                          style={{ background: '#fffbeb', color: '#D4A017' }}>
                          {t.firmCode}
                        </span>
                      </div>
                    </div>
                    <div className="col-span-3">
                      <p className="text-xs text-gray-600 truncate">{t.contactEmail}</p>
                      {t.contactPhone && <p className="text-xs text-gray-400 mt-0.5">{t.contactPhone}</p>}
                    </div>
                    <div className="col-span-2">
                      <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${PLAN_COLORS[t.subscriptionPlan] ?? 'bg-gray-100 text-gray-600'}`}>
                        {t.subscriptionPlan}
                      </span>
                    </div>
                    <div className="col-span-1">
                      <span className="text-sm font-semibold text-gray-700">{t.userCount}</span>
                    </div>
                    <div className="col-span-1">
                      <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${t.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>
                        {t.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                    <div className="col-span-1 flex justify-end">
                      <ChevronRight size={16} className="text-gray-300" />
                    </div>
                  </div>

                  {/* Mobile row */}
                  <div className="sm:hidden flex items-center justify-between px-4 py-4 gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-gray-900 truncate">{t.name}</p>
                      <p className="text-xs text-gray-400 truncate">{t.contactEmail}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${PLAN_COLORS[t.subscriptionPlan] ?? 'bg-gray-100 text-gray-600'}`}>
                          {t.subscriptionPlan}
                        </span>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${t.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>
                          {t.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                    </div>
                    <ChevronRight size={16} className="text-gray-300 flex-shrink-0" />
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {showCreate && (
        <CreateTenantModal
          onClose={() => setShowCreate(false)}
          onCreated={handleTenantCreated}
        />
      )}

      {selectedTenant && (
        <TenantDetail
          tenant={selectedTenant}
          onClose={() => setSelected(null)}
          onUserCreated={() => {}}
          onToggle={handleToggle}
        />
      )}
    </div>
  )
}