import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  FileText, Clock, CheckCircle, AlertTriangle,
  ChevronRight, Plus
} from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import api from '../../api/axios'
import Sidebar from '../../components/Sidebar'

function StatCard({ icon, label, value, sub, color }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-4 sm:p-6 flex items-start gap-3 sm:gap-4">
      <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${color}`}>
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-xs sm:text-sm text-gray-500 truncate">{label}</p>
        <p className="text-2xl sm:text-3xl font-bold text-gray-900 mt-0.5">{value}</p>
        {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
      </div>
    </div>
  )
}

export default function FirmDashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [contracts, setContracts] = useState([])
  const [approvals, setApprovals] = useState([])
  const [loading, setLoading]     = useState(true)

  useEffect(() => {
    async function fetchData() {
      try {
        const [contractsRes, approvalsRes] = await Promise.all([
          api.get('/contracts'),
          api.get('/approvals')
        ])
        setContracts(contractsRes.data)
        setApprovals(approvalsRes.data)
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  const total      = contracts.length
  const pending    = approvals.filter(a => a.status === 'Pending').length
  const approved   = contracts.filter(c => c.status === 'Approved').length
  const expiringSoon = contracts.filter(c => {
    if (!c.expiryDate) return false
    const days = Math.ceil((new Date(c.expiryDate) - new Date()) / (1000 * 60 * 60 * 24))
    return days <= 30 && days > 0
  }).length

  const recentContracts = [...contracts]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 5)

  const statusColor = {
    Draft:       'text-gray-600',
    Submitted:   'text-blue-600',
    UnderReview: 'text-yellow-700',
    Approved:    'text-green-700',
    Rejected:    'text-red-600',
    Expired:     'text-orange-600',
    Archived:    'text-gray-500',
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar active="Dashboard" />

      <main className="md:ml-64 pt-16 md:pt-0 p-4 sm:p-6 lg:p-8">
        {/* Header */}
        <div className="flex items-start sm:items-center justify-between mb-6 sm:mb-8 gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
              Good day, {user?.fullName?.split(' ')[0]} 👋
            </h1>
            <p className="text-gray-500 text-sm mt-1">
              Here's what's happening with your contracts today.
            </p>
          </div>
          {(user?.role === 'Admin' || user?.role === 'Staff') && (
            <button
              onClick={() => navigate('/contracts')}
              className="flex items-center gap-2 text-white px-3 sm:px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors flex-shrink-0"
              style={{ background: '#D4A017' }}>
              <Plus size={16} />
              <span className="hidden sm:inline">New Contract</span>
              <span className="sm:hidden">New</span>
            </button>
          )}
        </div>

        {/* Stat cards */}
        {loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6 mb-6 sm:mb-8">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="bg-white rounded-2xl border border-gray-100 p-4 sm:p-6 h-24 sm:h-32 animate-pulse">
                <div className="bg-gray-100 rounded-xl w-10 h-10 mb-3" />
                <div className="bg-gray-100 rounded h-3 w-20 mb-2" />
                <div className="bg-gray-100 rounded h-6 w-12" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6 mb-6 sm:mb-8">
            <StatCard
              icon={<FileText className="text-blue-600" size={20} />}
              label="Total Contracts" value={total} sub="All time"
              color="bg-blue-50" />
            <StatCard
              icon={<Clock className="text-yellow-600" size={20} />}
              label="Pending Approvals" value={pending} sub="Awaiting decision"
              color="bg-yellow-50" />
            <StatCard
              icon={<CheckCircle className="text-green-600" size={20} />}
              label="Approved" value={approved} sub="Fully approved"
              color="bg-green-50" />
            <StatCard
              icon={<AlertTriangle className="text-orange-600" size={20} />}
              label="Expiring Soon" value={expiringSoon} sub="Within 30 days"
              color="bg-orange-50" />
          </div>
        )}

        {/* Recent contracts */}
        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
          <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-gray-100">
            <h2 className="font-semibold text-gray-900 text-sm sm:text-base">Recent Contracts</h2>
            <button onClick={() => navigate('/contracts')}
              className="flex items-center gap-1 text-sm font-medium"
              style={{ color: '#D4A017' }}>
              View all <ChevronRight size={16} />
            </button>
          </div>

          {loading ? (
            <div className="p-4 sm:p-6 space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="animate-pulse flex gap-4">
                  <div className="bg-gray-100 rounded h-4 flex-1" />
                  <div className="bg-gray-100 rounded h-4 w-20" />
                </div>
              ))}
            </div>
          ) : recentContracts.length === 0 ? (
            <div className="py-12 text-center text-gray-400">
              <FileText size={36} className="mx-auto mb-3 opacity-30" />
              <p className="text-sm">No contracts yet</p>
              <button onClick={() => navigate('/contracts')}
                className="mt-3 text-sm font-medium" style={{ color: '#D4A017' }}>
                Create your first contract
              </button>
            </div>
          ) : (
            <div className="divide-y divide-gray-50">
              {recentContracts.map(c => (
                <button key={c.contractId}
                  onClick={() => navigate(`/contracts/${c.contractId}`)}
                  className="w-full flex items-center gap-3 sm:gap-4 px-4 sm:px-6 py-3 sm:py-4 hover:bg-gray-50 transition-colors text-left">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{c.title}</p>
                    <p className="text-xs text-gray-400 mt-0.5 truncate">
                      {c.partyOneName} · {c.partyTwoName}
                    </p>
                  </div>
                  <span className="hidden sm:block text-xs text-gray-400 whitespace-nowrap flex-shrink-0">
                    {c.contractType}
                  </span>
                  <span className={`text-xs font-medium flex-shrink-0 ${statusColor[c.status] ?? 'text-gray-600'}`}>
                    {c.status}
                  </span>
                  <ChevronRight size={16} className="text-gray-300 flex-shrink-0" />
                </button>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}