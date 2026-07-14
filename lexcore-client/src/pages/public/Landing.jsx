import { useNavigate } from 'react-router-dom'
import { Scale, Shield, FileText, Bell, Users, ArrowRight, CheckCircle } from 'lucide-react'

function GeoHero({ children }) {
  return (
    <div className="relative overflow-hidden" style={{ background: '#1a1a2e' }}>
      <svg className="absolute inset-0 w-full h-full opacity-[0.06] pointer-events-none"
        viewBox="0 0 1200 700" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice">
        <line x1="0" y1="0" x2="1200" y2="700" stroke="white" strokeWidth="1"/>
        <line x1="300" y1="0" x2="1200" y2="525" stroke="white" strokeWidth="1"/>
        <line x1="600" y1="0" x2="1200" y2="350" stroke="white" strokeWidth="1"/>
        <line x1="900" y1="0" x2="1200" y2="175" stroke="white" strokeWidth="1"/>
        <line x1="0" y1="175" x2="900" y2="700" stroke="white" strokeWidth="1"/>
        <line x1="0" y1="350" x2="600" y2="700" stroke="white" strokeWidth="1"/>
        <line x1="0" y1="525" x2="300" y2="700" stroke="white" strokeWidth="1"/>
        <circle cx="600" cy="350" r="300" fill="none" stroke="white" strokeWidth="1"/>
        <circle cx="600" cy="350" r="200" fill="none" stroke="white" strokeWidth="1"/>
        <circle cx="600" cy="350" r="100" fill="none" stroke="white" strokeWidth="1"/>
      </svg>
      <div className="absolute -top-40 -right-40 w-96 h-96 rounded-full pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(212,160,23,0.15) 0%, transparent 70%)' }} />
      <div className="absolute -bottom-20 -left-20 w-80 h-80 rounded-full pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(212,160,23,0.08) 0%, transparent 70%)' }} />
      {children}
    </div>
  )
}

// Smooth scroll helper
function scrollTo(id) {
  const el = document.getElementById(id)
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

export default function Landing() {
  const navigate = useNavigate()

  return (
    <div className="min-h-screen bg-white font-sans">
      {/* ── NAVBAR ─────────────────────────────────────────── */}
      <nav className="fixed top-0 left-0 right-0 z-50" style={{ background: '#1a1a2e' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Scale style={{ color: '#D4A017' }} size={24} />
            <span className="text-xl sm:text-2xl font-bold">
              <span className="text-gray-400">Lex</span>
              <span style={{ color: '#D4A017' }}>Core</span>
            </span>
          </div>

          {/* Desktop nav links */}
          <div className="hidden md:flex items-center gap-8 text-sm"
            style={{ color: 'rgba(255,255,255,0.6)' }}>
            <button onClick={() => scrollTo('features')}
              className="hover:text-white transition-colors">Features</button>
            <button onClick={() => scrollTo('how-it-works')}
              className="hover:text-white transition-colors">How It Works</button>
            <button onClick={() => navigate('/firms')}
              className="hover:text-white transition-colors">Find a Lawyer</button>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button onClick={() => navigate('/client/login')}
              className="text-xs sm:text-sm transition-colors px-3 sm:px-4 py-2"
              style={{ color: 'rgba(255,255,255,0.6)' }}
              onMouseEnter={e => e.currentTarget.style.color = 'white'}
              onMouseLeave={e => e.currentTarget.style.color = 'rgba(255,255,255,0.6)'}>
              Client Login
            </button>
            <button onClick={() => navigate('/login')}
              className="text-xs sm:text-sm px-3 sm:px-4 py-2 rounded-lg font-semibold transition-opacity hover:opacity-90"
              style={{ background: '#D4A017', color: '#1a1a2e' }}>
              Firm Login
            </button>
          </div>
        </div>
      </nav>

      {/* ── HERO ─────────────────────────────────────────────── */}
      <GeoHero>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-32 sm:pt-40 pb-20 sm:pb-28 flex flex-col items-center text-center">
          <div className="inline-flex items-center gap-2 text-xs font-semibold px-4 py-2 rounded-full mb-6"
            style={{ background: 'rgba(212,160,23,0.15)', color: '#D4A017', border: '1px solid rgba(212,160,23,0.3)' }}>
            <Shield size={13} />
            Trusted by Law Firms Across the Philippines
          </div>

          <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold text-white leading-tight max-w-4xl">
            Contract Management{' '}
            <span style={{ color: '#D4A017' }}>Built for</span>{' '}
            Law Firms
          </h1>

          <p className="mt-6 text-base sm:text-lg max-w-2xl leading-relaxed px-4"
            style={{ color: 'rgba(255,255,255,0.6)' }}>
            LexCore is a multi-tenant SaaS platform that helps law firms create,
            manage, approve, and track legal contracts — all in one secure place.
          </p>

          <div className="mt-8 sm:mt-10 flex flex-col sm:flex-row gap-3 sm:gap-4 w-full sm:w-auto px-4 sm:px-0">
            <button onClick={() => navigate('/firms')}
              className="flex items-center justify-center gap-2 px-6 sm:px-8 py-3 sm:py-4 rounded-xl text-sm sm:text-base font-bold transition-opacity hover:opacity-90"
              style={{ background: '#D4A017', color: '#1a1a2e' }}>
              Find a Law Firm
              <ArrowRight size={18} />
            </button>
            <button onClick={() => navigate('/client/register')}
              className="flex items-center justify-center gap-2 px-6 sm:px-8 py-3 sm:py-4 rounded-xl text-sm sm:text-base font-semibold transition-colors"
              style={{ border: '1px solid rgba(255,255,255,0.2)', color: 'rgba(255,255,255,0.8)' }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = '#D4A017'; e.currentTarget.style.color = '#D4A017' }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.2)'; e.currentTarget.style.color = 'rgba(255,255,255,0.8)' }}>
              Get Started Free
            </button>
          </div>

          {/* Stats */}
          <div className="mt-16 sm:mt-20 grid grid-cols-3 gap-6 sm:gap-12 w-full max-w-2xl pt-10 sm:pt-12 px-4 sm:px-0"
            style={{ borderTop: '1px solid rgba(255,255,255,0.1)' }}>
            {[
              { value: '100%', label: 'Secure & Encrypted' },
              { value: 'Multi', label: 'Tenant Isolated' },
              { value: '24/7', label: 'Contract Monitoring' },
            ].map(stat => (
              <div key={stat.label} className="text-center">
                <div className="text-2xl sm:text-3xl font-bold" style={{ color: '#D4A017' }}>{stat.value}</div>
                <div className="text-xs sm:text-sm mt-1" style={{ color: 'rgba(255,255,255,0.5)' }}>{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </GeoHero>

      {/* ── FEATURES ─────────────────────────────────────────── */}
      <section id="features" className="py-16 sm:py-24 px-4 sm:px-6 bg-white"
        style={{ scrollMarginTop: '64px' }}>
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-10 sm:mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
              Everything your firm needs
            </h2>
            <p className="text-gray-500 text-base sm:text-lg max-w-2xl mx-auto">
              Built specifically for law firms, LexCore handles the entire
              contract lifecycle from draft to archive.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-8">
            {[
              { icon: <FileText className="text-amber-600" size={22} />, title: 'Contract Creation',    desc: 'Create contracts from pre-built templates or from scratch. Version history saved automatically on every edit.' },
              { icon: <CheckCircle className="text-amber-600" size={22} />, title: 'Approval Workflow', desc: 'Structured approval pipeline — Draft → Submitted → Under Review → Approved or Rejected — with full history.' },
              { icon: <Shield className="text-amber-600" size={22} />, title: 'Compliance Monitoring',  desc: 'Flag compliance issues on any contract. Track resolution status and keep your firm audit-ready.' },
              { icon: <Bell className="text-amber-600" size={22} />, title: 'Expiry Alerts',            desc: 'Automated email alerts at 30, 15, and 7 days before a contract expires. Never miss a renewal.' },
              { icon: <Users className="text-amber-600" size={22} />, title: 'Role-Based Access',       desc: 'Admins, Lawyers, and Staff each see only what they need. Full isolation between firms.' },
              { icon: <Scale className="text-amber-600" size={22} />, title: 'Multi-Tenant SaaS',       desc: 'Each law firm operates in a fully isolated environment. One platform, infinite firms.' },
            ].map((feature, i) => (
              <div key={i} className="p-5 sm:p-6 rounded-xl border border-gray-100 hover:border-amber-200 hover:shadow-sm transition-all">
                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-amber-50 rounded-lg flex items-center justify-center mb-3 sm:mb-4">
                  {feature.icon}
                </div>
                <h3 className="font-semibold text-gray-900 mb-2 text-sm sm:text-base">{feature.title}</h3>
                <p className="text-gray-500 text-xs sm:text-sm leading-relaxed">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ─────────────────────────────────────── */}
      <section id="how-it-works" className="py-16 sm:py-24 px-4 sm:px-6 bg-gray-50"
        style={{ scrollMarginTop: '64px' }}>
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-10 sm:mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">How it works</h2>
            <p className="text-gray-500 text-base sm:text-lg">
              Whether you're a law firm or a client seeking legal help.
            </p>
          </div>
          <div className="grid md:grid-cols-2 gap-10 sm:gap-16">
            <div>
              <h3 className="text-lg sm:text-xl font-bold text-gray-900 mb-5 sm:mb-6 flex items-center gap-2">
                <Scale className="text-amber-600" size={20} />
                For Law Firms
              </h3>
              <div className="space-y-5 sm:space-y-6">
                {[
                  { step: '01', title: 'Register your firm',  desc: 'Sign up and set up your firm profile with your legal specializations.' },
                  { step: '02', title: 'Add your team',       desc: 'Invite Admins, Lawyers, and Staff with role-based permissions.' },
                  { step: '03', title: 'Manage contracts',    desc: 'Create, track, and approve contracts through the full lifecycle.' },
                  { step: '04', title: 'Stay compliant',      desc: 'Automated alerts, audit logs, and compliance monitoring keep you covered.' },
                ].map((item, i) => (
                  <div key={i} className="flex gap-4">
                    <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-amber-600 text-white flex items-center justify-center text-xs sm:text-sm font-bold shrink-0">
                      {item.step}
                    </div>
                    <div>
                      <div className="font-semibold text-gray-900 mb-1 text-sm sm:text-base">{item.title}</div>
                      <div className="text-gray-500 text-xs sm:text-sm">{item.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <h3 className="text-lg sm:text-xl font-bold text-gray-900 mb-5 sm:mb-6 flex items-center gap-2">
                <Users className="text-amber-600" size={20} />
                For Clients
              </h3>
              <div className="space-y-5 sm:space-y-6">
                {[
                  { step: '01', title: 'Create an account',      desc: 'Register for free as a client on the LexCore platform.' },
                  { step: '02', title: 'Browse law firms',        desc: 'Filter firms by legal specialization to find the right fit.' },
                  { step: '03', title: 'Submit an inquiry',       desc: 'Send your case details directly to your chosen firm.' },
                  { step: '04', title: 'Get assigned a lawyer',   desc: 'The firm reviews your inquiry and assigns a lawyer to your case.' },
                ].map((item, i) => (
                  <div key={i} className="flex gap-4">
                    <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-gray-800 text-white flex items-center justify-center text-xs sm:text-sm font-bold shrink-0">
                      {item.step}
                    </div>
                    <div>
                      <div className="font-semibold text-gray-900 mb-1 text-sm sm:text-base">{item.title}</div>
                      <div className="text-gray-500 text-xs sm:text-sm">{item.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── CTA ──────────────────────────────────────────────── */}
      <section className="py-16 sm:py-24 px-4 sm:px-6" style={{ background: '#1a1a2e' }}>
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
            Ready to modernize your firm?
          </h2>
          <p className="text-amber-100 text-base sm:text-lg mb-8 sm:mb-10">
            Join LexCore and bring your contract management into the 21st century.
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-3 sm:gap-4">
            <button onClick={() => navigate('/firms')}
              className="bg-white text-amber-600 px-6 py-3 rounded-lg font-medium hover:bg-amber-50 transition-colors text-sm sm:text-base">
              Browse Law Firms
            </button>
            <button onClick={() => navigate('/client/register')}
              className="border border-white text-white px-6 py-3 rounded-lg font-medium hover:bg-white hover:text-gray-900 transition-colors text-sm sm:text-base">
              Register as Client
            </button>
          </div>
        </div>
      </section>

      {/* ── FOOTER ───────────────────────────────────────────── */}
      <footer className="py-6 sm:py-8 px-4 sm:px-6 bg-gray-900 text-center">
        <div className="flex items-center justify-center gap-2 mb-2">
          <Scale className="text-amber-600" size={18} />
          <span className="text-white font-bold text-sm">
            <span className="text-gray-400">Lex</span>
            <span className="text-amber-600">Core</span>
          </span>
        </div>
        <p className="text-gray-500 text-xs sm:text-sm">
          © 2026 LexCore. Multi-Tenant Contract Management for Law Firms.
        </p>
        <p className="text-gray-700 text-xs mt-1">
          <a href="/superadmin/login" className="hover:text-gray-500 transition-colors">
            Platform Administration
          </a>
        </p>
      </footer>
    </div>
  )
}