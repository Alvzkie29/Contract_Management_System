import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { GoogleReCaptchaProvider } from 'react-google-recaptcha-v3'

// Public pages
import Landing     from './pages/public/Landing'
import FirmDirectory from './pages/public/FirmDirectory'
import FirmProfile from './pages/public/FirmProfile'

// Auth pages
import Login       from './pages/auth/Login'
import Register    from './pages/auth/Register'
import ClientLogin from './pages/auth/ClientLogin'
import ClientRegister from './pages/auth/ClientRegister'
import TwoFA from './pages/auth/TwoFA'
import ForgotPassword from './pages/auth/ForgotPassword'
import ResetPassword  from './pages/auth/ResetPassword'

// Firm pages
import FirmDashboard  from './pages/firm/Dashboard'
import Contracts      from './pages/firm/Contracts'
import ContractDetail from './pages/firm/ContractDetail'
import Approvals      from './pages/firm/Approvals'
import AuditLogs      from './pages/firm/AuditLogs'
import UserManagement from './pages/firm/UserManagement'
import Inquiries from './pages/firm/Inquiries'
import Settings from './pages/firm/Settings'
import Profile from './pages/firm/Profile'
import Templates from './pages/firm/Templates'
import ComplianceFlags from './pages/firm/ComplianceFlags'

// Client pages
import ClientDashboard from './pages/client/Dashboard'
import MyInquiries     from './pages/client/MyInquiries'

// Super Admin pages
import TenantManagement from './pages/superadmin/TenantManagement'
import SuperAdminLogin from './pages/auth/SuperAdminLogin'

// Protected route wrapper
function ProtectedRoute({ children, allowedRoles }) {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  if (allowedRoles && !allowedRoles.includes(user.role))
    return <Navigate to="/" replace />
  return children
}

function AppRoutes() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/"          element={<Landing />} />
      <Route path="/firms"     element={<FirmDirectory />} />
      <Route path="/firms/:slug" element={<FirmProfile />} />

      {/* Auth */}
      <Route path="/login"            element={<Login />} />
      <Route path="/register"         element={<Register />} />
      <Route path="/client/login"     element={<ClientLogin />} />
      <Route path="/client/register"  element={<ClientRegister />} />
      <Route path="/login/2fa" element={<TwoFA />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password"  element={<ResetPassword />} />

      {/* Firm */}
      <Route path="/dashboard" element={
        <ProtectedRoute allowedRoles={['Admin','Lawyer','Staff']}>
          <FirmDashboard />
        </ProtectedRoute>
      }/>
      <Route path="/contracts" element={
        <ProtectedRoute allowedRoles={['Admin','Lawyer','Staff']}>
          <Contracts />
        </ProtectedRoute>
      }/>
      <Route path="/contracts/:id" element={
        <ProtectedRoute allowedRoles={['Admin','Lawyer','Staff']}>
          <ContractDetail />
        </ProtectedRoute>
      }/>
      <Route path="/approvals" element={
        <ProtectedRoute allowedRoles={['Admin','Lawyer','Staff']}>
          <Approvals />
        </ProtectedRoute>
      }/>
      <Route path="/templates" element={
        <ProtectedRoute allowedRoles={['Admin', 'Lawyer', 'Staff']}>
          <Templates />
        </ProtectedRoute>
      }/>
      <Route path="/audit-logs" element={
        <ProtectedRoute allowedRoles={['Admin']}>
          <AuditLogs />
        </ProtectedRoute>
      }/>
      <Route path="/users" element={
        <ProtectedRoute allowedRoles={['Admin']}>
          <UserManagement />
        </ProtectedRoute>
      }/>
      <Route path="/inquiries" element={
        <ProtectedRoute allowedRoles={['Admin', 'Lawyer', 'Staff']}>
          <Inquiries />
        </ProtectedRoute>
      }/>
      <Route path="/settings" element={
        <ProtectedRoute allowedRoles={['Admin']}>
          <Settings />
        </ProtectedRoute>
      }/>
      <Route path="/compliance" element={
        <ProtectedRoute allowedRoles={['Admin', 'Lawyer', 'Staff']}>
          <ComplianceFlags />
        </ProtectedRoute>
      }/>

      {/* Client */}
      <Route path="/client/dashboard" element={
        <ProtectedRoute allowedRoles={['Client']}>
          <ClientDashboard />
        </ProtectedRoute>
      }/>
      <Route path="/client/inquiries" element={
        <ProtectedRoute allowedRoles={['Client']}>
          <MyInquiries />
        </ProtectedRoute>
      }/>

      {/* Super Admin */}
      <Route path="/superadmin/tenants" element={
        <ProtectedRoute allowedRoles={['SuperAdmin']}>
          <TenantManagement />
        </ProtectedRoute>
      }/>
      <Route path="/superadmin/login" element={<SuperAdminLogin />} />

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
      <Route path="/profile" element={
        <ProtectedRoute allowedRoles={['Admin', 'Lawyer', 'Staff']}>
          <Profile />
        </ProtectedRoute>
      }/>
    </Routes>
  )
}

export default function App() {
  return (
    <GoogleReCaptchaProvider reCaptchaKey={import.meta.env.VITE_RECAPTCHA_SITE_KEY}>
      <BrowserRouter>          
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </BrowserRouter>
    </GoogleReCaptchaProvider>
  )
}