import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { Shield, AlertTriangle, Eye, EyeOff, Loader2, Chrome } from 'lucide-react'
import { cn } from '@/lib/utils'

export default function LoginPage() {
  const { loginWithEmail, loginWithGoogle } = useAuth()
  const navigate = useNavigate()

  const [tab, setTab] = useState('login') // 'login' | 'register'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [role, setRole] = useState('Volunteer')
  const [ngo, setNgo] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      if (tab === 'login') {
        await loginWithEmail(email, password)
      } else {
        await register(email, password, name, role, ngo)
      }
      navigate('/dashboard')
    } catch (err) {
      setError(err.message.replace('Firebase: ', ''))
    } finally {
      setLoading(false)
    }
  }

  async function handleGoogle() {
    setError('')
    setLoading(true)
    try {
      await loginWithGoogle()
      navigate('/dashboard')
    } catch (err) {
      setError(err.message.replace('Firebase: ', ''))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex bg-navy-950 overflow-hidden relative">
      {/* Animated background */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute inset-0 bg-hero-pattern opacity-40" />
        <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] rounded-full bg-amber-500/5 blur-3xl animate-pulse-slow" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[600px] h-[600px] rounded-full bg-crisis-teal/5 blur-3xl animate-pulse-slow" style={{ animationDelay: '1.5s' }} />
        <div className="absolute top-1/2 left-1/3 w-[400px] h-[400px] rounded-full bg-crisis-red/3 blur-3xl animate-pulse-slow" style={{ animationDelay: '3s' }} />
      </div>

      {/* Left panel — branding */}
      <div className="hidden lg:flex flex-col justify-between w-1/2 p-12 relative">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500 flex items-center justify-center shadow-glow-amber">
            <Shield className="w-6 h-6 text-navy-950" />
          </div>
          <span className="text-xl font-bold text-white tracking-tight">NGO HELPER</span>
        </div>

        <div className="space-y-6">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-crisis-red/80 pulse-ring" />
            <span className="text-xs text-slate-400 font-mono uppercase tracking-widest">Live Crisis Coordination Active</span>
          </div>
          <h1 className="text-5xl font-black text-white leading-tight">
            Coordinate.<br />
            <span className="text-amber-400">Respond.</span><br />
            Save Lives.
          </h1>
          <p className="text-slate-400 text-lg leading-relaxed max-w-md">
            The AI-powered multi-NGO disaster coordination intelligence platform. 
            Real-time maps, crisis memory, and volunteer management — all in one command center.
          </p>

          <div className="grid grid-cols-3 gap-4 pt-4">
            {[
              { label: 'Active Zones', value: '47', color: 'text-amber-400' },
              { label: 'Volunteers', value: '2,840', color: 'text-crisis-teal' },
              { label: 'NGOs Linked', value: '18', color: 'text-crisis-green' },
            ].map(s => (
              <div key={s.label} className="glass-card p-4 text-center">
                <div className={cn('text-2xl font-bold', s.color)}>{s.value}</div>
                <div className="text-xs text-slate-500 mt-1">{s.label}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="text-slate-600 text-sm">
          © 2026 NGO HELPER Platform · Built for humanitarian response
        </div>
      </div>

      {/* Right panel — auth form */}
      <div className="flex-1 flex items-center justify-center p-6 relative">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="flex items-center gap-2 mb-8 lg:hidden">
            <div className="w-9 h-9 rounded-xl bg-amber-500 flex items-center justify-center shadow-glow-amber">
              <Shield className="w-5 h-5 text-navy-950" />
            </div>
            <span className="text-lg font-bold text-white">NGO HELPER</span>
          </div>

          <div className="glass-card p-8 animate-slide-up">
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-white">
                {tab === 'login' ? 'Sign in to your account' : 'Create your account'}
              </h2>
              <p className="text-slate-400 text-sm mt-1">
                {tab === 'login'
                  ? 'Access the disaster coordination command center'
                  : 'Join the NGO HELPER coordination network'}
              </p>
            </div>

            {/* Tab switch */}
            <div className="flex bg-white/5 rounded-lg p-1 mb-6">
              {['login', 'register'].map(t => (
                <button
                  key={t}
                  id={`auth-tab-${t}`}
                  onClick={() => { setTab(t); setError('') }}
                  className={cn(
                    'flex-1 py-2 text-sm font-medium rounded-md transition-all duration-200',
                    tab === t
                      ? 'bg-amber-500 text-navy-950 shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  )}
                >
                  {t === 'login' ? 'Sign In' : 'Register'}
                </button>
              ))}
            </div>

            {error && (
              <div className="flex items-start gap-2 p-3 rounded-lg bg-crisis-red/10 border border-crisis-red/20 mb-4 animate-fade-in">
                <AlertTriangle className="w-4 h-4 text-crisis-red mt-0.5 shrink-0" />
                <p className="text-sm text-crisis-red">{error}</p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {tab === 'register' && (
                <>
                  <div>
                    <label className="text-xs font-medium text-slate-400 uppercase tracking-wide block mb-1.5">
                      Full Name
                    </label>
                    <input
                      id="auth-name"
                      type="text"
                      value={name}
                      onChange={e => setName(e.target.value)}
                      placeholder="Dr. Sarah Khan"
                      className="input-field"
                      required
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-medium text-slate-400 uppercase tracking-wide block mb-1.5">
                        Role
                      </label>
                      <select
                        value={role}
                        onChange={e => setRole(e.target.value)}
                        className="input-field appearance-none cursor-pointer"
                        required
                      >
                        <option value="Volunteer">Volunteer</option>
                        <option value="Coordinator">Coordinator</option>
                        <option value="NGO Admin">NGO Admin</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-slate-400 uppercase tracking-wide block mb-1.5">
                        NGO Organization
                      </label>
                      <input
                        value={ngo}
                        onChange={e => setNgo(e.target.value)}
                        placeholder="Red Cross..."
                        className="input-field"
                        required
                      />
                    </div>
                  </div>
                </>
              )}

              <div>
                <label className="text-xs font-medium text-slate-400 uppercase tracking-wide block mb-1.5">
                  Email Address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="coordinator@ngo.org"
                  className="input-field"
                  required
                  autoComplete="email"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-slate-400 uppercase tracking-wide block mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="auth-password"
                    type={showPass ? 'text' : 'password'}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="input-field pr-10"
                    required
                    autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(v => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors"
                    aria-label="Toggle password visibility"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                id="auth-submit"
                type="submit"
                disabled={loading}
                className="btn-primary w-full mt-2"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : null}
                {tab === 'login' ? 'Sign In' : 'Create Account'}
              </button>
            </form>

            <div className="relative my-5">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-white/10" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="bg-navy-950 px-3 text-slate-500">or continue with</span>
              </div>
            </div>

            <button
              id="auth-google"
              onClick={handleGoogle}
              disabled={loading}
              className="btn-secondary w-full"
            >
              <Chrome className="w-4 h-4 text-amber-400" />
              Google Account
            </button>

            <p className="text-center text-xs text-slate-500 mt-6">
              By signing in, you agree to our terms of service and privacy policy.
              This platform is for authorized NGO coordinators only.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
