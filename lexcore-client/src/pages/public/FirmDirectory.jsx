import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Scale, Search, MapPin, ChevronRight, ArrowLeft, SlidersHorizontal } from 'lucide-react'
import api from '../../api/axios'
import PublicNavbar from '../../components/PublicNavbar'

export default function FirmDirectory() {
  const navigate = useNavigate()
  const [firms, setFirms]               = useState([])
  const [specs, setSpecs]               = useState([])
  const [loading, setLoading]           = useState(true)
  const [search, setSearch]             = useState('')
  const [selectedSpec, setSelectedSpec] = useState('')
  const [showFilter, setShowFilter]     = useState(false)

  useEffect(() => {
    async function fetchData() {
      try {
        const [firmsRes, specsRes] = await Promise.all([
          api.get('/public/firms'),
          api.get('/public/specializations')
        ])
        setFirms(firmsRes.data)
        setSpecs(specsRes.data)
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  useEffect(() => {
    async function fetchFiltered() {
      try {
        const url = selectedSpec
          ? `/public/firms?specializationId=${selectedSpec}`
          : '/public/firms'
        const { data } = await api.get(url)
        setFirms(data)
      } catch (err) {
        console.error(err)
      }
    }
    fetchFiltered()
  }, [selectedSpec])

  const filtered = firms.filter(f =>
    f.name.toLowerCase().includes(search.toLowerCase()) ||
    f.specializations?.some(s => s.name.toLowerCase().includes(search.toLowerCase()))
  )

  return (
    <div className="min-h-screen" style={{ background: '#f8f7f4' }}>
      <PublicNavbar />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
        <button onClick={() => navigate('/')}
          className="flex items-center gap-1 text-sm text-gray-400 hover:text-gray-600 mb-6 transition-colors">
          <ArrowLeft size={16} />
          Back to home
        </button>

        <div className="mb-6 sm:mb-8">
          <p className="text-xs font-semibold uppercase tracking-widest mb-1"
            style={{ color: '#D4A017' }}>Directory</p>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Find a Law Firm</h1>
          <p className="text-gray-500 mt-1 text-sm">
            {firms.length} law firm{firms.length !== 1 ? 's' : ''} registered on LexCore
          </p>
        </div>

        {/* Search + filter */}
        <div className="flex gap-2 sm:gap-3 mb-6">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input type="text" value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search by name or specialization..."
              className="w-full pl-9 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-400" />
          </div>
          {/* Mobile filter toggle */}
          <button onClick={() => setShowFilter(!showFilter)}
            className="sm:hidden flex items-center gap-1.5 px-3 py-2.5 bg-white border border-gray-200 rounded-xl text-sm text-gray-600">
            <SlidersHorizontal size={15} />
          </button>
          {/* Desktop filter */}
          <select value={selectedSpec} onChange={e => setSelectedSpec(e.target.value)}
            className="hidden sm:block bg-white border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400">
            <option value="">All Specializations</option>
            {specs.map(s => (
              <option key={s.specializationId} value={s.specializationId}>{s.name}</option>
            ))}
          </select>
        </div>

        {/* Mobile filter dropdown */}
        {showFilter && (
          <div className="sm:hidden mb-4">
            <select value={selectedSpec} onChange={e => { setSelectedSpec(e.target.value); setShowFilter(false) }}
              className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400">
              <option value="">All Specializations</option>
              {specs.map(s => (
                <option key={s.specializationId} value={s.specializationId}>{s.name}</option>
              ))}
            </select>
          </div>
        )}

        {/* Firm cards */}
        {loading ? (
          <div className="space-y-3">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="animate-pulse bg-white rounded-2xl border border-gray-100 p-5 h-28" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 text-gray-400">
            <Search size={40} className="mx-auto mb-3 opacity-20" />
            <p className="text-sm">No law firms found</p>
            <p className="text-xs mt-1">Try adjusting your search or filter</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map(firm => (
              <button key={firm.tenantId}
                onClick={() => navigate(`/firms/${firm.slug}`)}
                className="w-full bg-white rounded-2xl border border-gray-100 p-4 sm:p-5 text-left hover:border-amber-300 hover:shadow-md transition-all flex items-center gap-4">
                <div className={`w-12 h-12 sm:w-14 sm:h-14 rounded-xl flex items-center justify-center flex-shrink-0 overflow-hidden ${firm.logoUrl ? '' : 'bg-amber-50'}`}>
                  {firm.logoUrl
                    ? <img src={firm.logoUrl} alt={firm.name} className="w-full h-full object-cover" />
                    : <Scale className="text-amber-600" size={22} />}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm sm:text-base font-semibold text-gray-900 truncate">{firm.name}</h3>
                  {firm.address && (
                    <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5">
                      <MapPin size={10} />
                      <span className="truncate">{firm.address}</span>
                    </p>
                  )}
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {firm.specializations?.slice(0, 3).map(s => (
                      <span key={s.specializationId}
                        className="text-xs bg-amber-50 text-amber-700 px-2 py-0.5 rounded-full font-medium">
                        {s.name}
                      </span>
                    ))}
                    {firm.specializations?.length > 3 && (
                      <span className="text-xs text-gray-400">+{firm.specializations.length - 3} more</span>
                    )}
                  </div>
                </div>
                <ChevronRight size={18} className="text-gray-300 flex-shrink-0" />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}