import { useState, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import {
  Shield, LayoutDashboard, MapPin, Users, FileText,
  Brain, BarChart2, Bell, LogOut, Menu, X, ChevronDown,
  Wifi, AlertTriangle,
} from 'lucide-react'
import { cn } from '@/lib/utils'

const NAV_ITEMS = [
  { to: '/dashboard',  icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/zones',      icon: MapPin,          label: 'Zone Details' },
  { to: '/volunteers', icon: Users,           label: 'Volunteers' },
  { to: '/reports',   icon: FileText,         label: 'Reports' },
  { to: '/crisis-memory', icon: Brain,        label: 'Crisis Memory' },
  { to: '/analytics', icon: BarChart2,        label: 'Analytics' },
]

export default function AppLayout({ children }) {
  const { user, userProfile, logout } = useAuth()
  const location = useLocation()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [alertCount] = useState(3)

  useEffect(() => {
    setSidebarOpen(false)
  }, [location])

  const Sidebar = ({ mobile = false }) => (
    <aside className={cn(
      'flex flex-col h-full bg-navy-950 border-r border-white/8',
      mobile ? 'w-72' : 'w-64',
    )}>
      {/* Logo */}
      <div className="flex items-center gap-3 px-5 py-5 border-b border-white/8">
        <div className="w-9 h-9 rounded-xl bg-amber-500 flex items-center justify-center shadow-glow-amber shrink-0">
          <Shield className="w-5 h-5 text-navy-950" />
        </div>
        <div>
          <div className="text-white font-bold text-sm tracking-tight">NGO HELPER</div>
          <div className="text-slate-500 text-xs flex items-center gap-1">
            <Wifi className="w-2.5 h-2.5 text-crisis-green" />
            <span>Live</span>
          </div>
        </div>
        {mobile && (
          <button onClick={() => setSidebarOpen(false)} className="ml-auto text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Active alert banner */}
      <div className="mx-3 mt-3 p-2.5 rounded-lg bg-crisis-red/10 border border-crisis-red/20 flex items-center gap-2">
        <AlertTriangle className="w-3.5 h-3.5 text-crisis-red shrink-0" />
        <span className="text-xs text-crisis-red font-medium">{alertCount} active critical alerts</span>
      </div>

      {/* Nav items */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {NAV_ITEMS.map(({ to, icon: Icon, label }) => {
          const active = location.pathname.startsWith(to)
          return (
            <Link
              key={to}
              id={`nav-${label.toLowerCase().replace(/\s+/g, '-')}`}
              to={to}
              className={active ? 'nav-link-active' : 'nav-link'}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {label}
            </Link>
          )
        })}
      </nav>

      {/* User section */}
      <div className="p-3 border-t border-white/8">
        <div className="flex items-center gap-3 p-3 rounded-lg hover:bg-white/5 transition-colors cursor-pointer">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center text-navy-950 font-bold text-sm shrink-0">
            {(user?.displayName || user?.email || 'U')[0].toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium text-white truncate">
              {user?.displayName || user?.email?.split('@')[0] || 'Coordinator'}
            </div>
            <div className="text-xs text-slate-500 truncate">
              {userProfile?.role || 'NGO Coordinator'}
            </div>
          </div>
          <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
        </div>
        <button
          id="nav-logout"
          onClick={logout}
          className="nav-link w-full mt-1 text-crisis-red/70 hover:text-crisis-red hover:bg-crisis-red/10"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>
    </aside>
  )

  return (
    <div className="flex h-screen overflow-hidden bg-navy-950">
      {/* Desktop sidebar */}
      <div className="hidden lg:flex shrink-0">
        <Sidebar />
      </div>

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 animate-slide-up">
            <Sidebar mobile />
          </div>
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top bar */}
        <header className="shrink-0 h-14 flex items-center gap-4 px-5 border-b border-white/8 bg-navy-950/80 backdrop-blur-sm">
          <button
            id="nav-menu-toggle"
            className="lg:hidden text-slate-400 hover:text-white"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="flex-1">
            <div className="text-sm font-medium text-slate-300 capitalize">
              {NAV_ITEMS.find(n => location.pathname.startsWith(n.to))?.label || 'Dashboard'}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              id="nav-alerts"
              className="relative p-2 text-slate-400 hover:text-white hover:bg-white/5 rounded-lg transition-colors"
            >
              <Bell className="w-4 h-4" />
              {alertCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-crisis-red text-white text-[10px] font-bold flex items-center justify-center">
                  {alertCount}
                </span>
              )}
            </button>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-5 lg:p-6">
          {children}
        </main>
      </div>
    </div>
  )
}
