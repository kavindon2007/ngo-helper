import { Navigate } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { Loader2, Shield } from 'lucide-react'

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-navy-950">
        <div className="w-12 h-12 rounded-xl bg-amber-500 flex items-center justify-center shadow-glow-amber">
          <Shield className="w-7 h-7 text-navy-950" />
        </div>
        <Loader2 className="w-6 h-6 text-amber-400 animate-spin" />
        <p className="text-slate-400 text-sm">Authenticating…</p>
      </div>
    )
  }

  return user ? children : <Navigate to="/login" replace />
}
