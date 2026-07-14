import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import {
  Scale, FileText, CheckCircle, Users, Bell,
  LogOut, MessageSquare, Settings, UserCircle,
  AlertTriangle, LayoutDashboard, Menu, X
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'

const ROLE_LINKS = {
  Admin: [
    { label: 'Dashboard',  icon: <LayoutDashboard size={18} />, path: '/dashboard' },
    { label: 'Contracts',  icon: <FileText size={18} />,        path: '/contracts' },
    { label: 'Templates',  icon: <FileText size={18} />,        path: '/templates' },
    { label: 'Approvals',  icon: <CheckCircle size={18} />,     path: '/approvals' },
    { label: 'Inquiries',  icon: <MessageSquare size={18} />,   path: '/inquiries' },
    { label: 'Compliance', icon: <AlertTriangle size={18} />,   path: '/compliance' },
    { label: 'Users',      icon: <Users size={18} />,           path: '/users' },
    { label: 'Audit Logs', icon: <Bell size={18} />,            path: '/audit-logs' },
    { label: 'Settings',   icon: <Settings size={18} />,        path: '/settings' },
    { label: 'Profile',    icon: <UserCircle size={18} />,      path: '/profile' },
  ],
  Lawyer: [
    { label: 'Dashboard',  icon: <LayoutDashboard size={18} />, path: '/dashboard' },
    { label: 'Contracts',  icon: <FileText size={18} />,        path: '/contracts' },
    { label: 'Templates',  icon: <FileText size={18} />,        path: '/templates' },
    { label: 'Approvals',  icon: <CheckCircle size={18} />,     path: '/approvals' },
    { label: 'Inquiries',  icon: <MessageSquare size={18} />,   path: '/inquiries' },
    { label: 'Compliance', icon: <AlertTriangle size={18} />,   path: '/compliance' },
    { label: 'Profile',    icon: <UserCircle size={18} />,      path: '/profile' },
  ],
  Staff: [
    { label: 'Dashboard',  icon: <LayoutDashboard size={18} />, path: '/dashboard' },
    { label: 'Contracts',  icon: <FileText size={18} />,        path: '/contracts' },
    { label: 'Templates',  icon: <FileText size={18} />,        path: '/templates' },
    { label: 'Approvals',  icon: <CheckCircle size={18} />,     path: '/approvals' },
    { label: 'Inquiries',  icon: <MessageSquare size={18} />,   path: '/inquiries' },
    { label: 'Profile',    icon: <UserCircle size={18} />,      path: '/profile' },
  ],
}

export default function Sidebar({ active }) {
  const navigate  = useNavigate()
  const location  = useLocation()
  const { user, logout } = useAuth()
  const [open, setOpen] = useState(false)

  // Close sidebar on route change
  useEffect(() => { setOpen(false) }, [location.pathname])

  // Prevent body scroll when sidebar is open on mobile
  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => { document.body.style.overflow = '' }
  }, [open])

  const links = ROLE_LINKS[user?.role] ?? ROLE_LINKS.Staff

  const SidebarContent = () => (
    <aside className="h-full w-64 flex flex-col" style={{ background: '#1a1a2e' }}>
      {/* Logo */}
      <div className="px-6 py-6 flex-shrink-0 flex items-center justify-between"
        style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
        <div className="flex items-center gap-2">
          <Scale style={{ color: '#D4A017' }} size={24} />
          <span className="text-xl font-bold">
            <span className="text-gray-400">Lex</span>
            <span style={{ color: '#D4A017' }}>Core</span>
          </span>
        </div>
        {/* Close button — mobile only */}
        <button onClick={() => setOpen(false)}
          className="md:hidden text-gray-400 hover:text-white transition-colors">
          <X size={20} />
        </button>
      </div>

      {/* User info */}
      <div className="px-6 py-4 flex-shrink-0"
        style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
        <p className="text-white text-sm font-medium truncate">{user?.fullName}</p>
        <span className="inline-block mt-1 text-xs px-2 py-0.5 rounded-full font-semibold"
          style={{ background: '#D4A017', color: '#1a1a2e' }}>
          {user?.role}
        </span>
      </div>

      {/* Nav links */}
      <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto"
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
        <style>{`aside nav::-webkit-scrollbar { display: none; }`}</style>
        {links.map(link => {
          const isActive = active === link.label
          return (
            <button key={link.path} onClick={() => navigate(link.path)}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all"
              style={{
                background: isActive ? '#D4A017' : 'transparent',
                color: isActive ? '#1a1a2e' : 'rgba(255,255,255,0.5)',
              }}
              onMouseEnter={e => { if (!isActive) { e.currentTarget.style.background = 'rgba(255,255,255,0.06)'; e.currentTarget.style.color = 'white' } }}
              onMouseLeave={e => { if (!isActive) { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'rgba(255,255,255,0.5)' } }}>
              {link.icon}
              {link.label}
            </button>
          )
        })}
      </nav>

      {/* Logout */}
      <div className="px-4 py-4 flex-shrink-0"
        style={{ borderTop: '1px solid rgba(255,255,255,0.08)' }}>
        <button onClick={logout}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm transition-all"
          style={{ color: 'rgba(255,255,255,0.4)' }}
          onMouseEnter={e => { e.currentTarget.style.background = 'rgba(239,68,68,0.1)'; e.currentTarget.style.color = '#fca5a5' }}
          onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'rgba(255,255,255,0.4)' }}>
          <LogOut size={18} />
          Sign out
        </button>
      </div>
    </aside>
  )

  return (
    <>
      {/* ── Desktop sidebar (always visible ≥ md) ── */}
      <div className="hidden md:block fixed left-0 top-0 h-screen w-64 z-40">
        <SidebarContent />
      </div>

      {/* ── Mobile hamburger button ── */}
      <button
        onClick={() => setOpen(true)}
        className="md:hidden fixed top-4 left-4 z-50 w-10 h-10 flex items-center justify-center rounded-xl shadow-lg"
        style={{ background: '#1a1a2e' }}>
        <Menu size={20} style={{ color: '#D4A017' }} />
      </button>

      {/* ── Mobile overlay + drawer ── */}
      {open && (
        <>
          {/* Backdrop */}
          <div
            className="md:hidden fixed inset-0 z-40 bg-black/60"
            onClick={() => setOpen(false)}
          />
          {/* Drawer */}
          <div className="md:hidden fixed left-0 top-0 h-full z-50 shadow-2xl">
            <SidebarContent />
          </div>
        </>
      )}
    </>
  )
}