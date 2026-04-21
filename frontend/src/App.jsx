import { lazy, Suspense } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from '@/context/AuthContext'
import ProtectedRoute from '@/components/layout/ProtectedRoute'
import AppLayout from '@/components/layout/AppLayout'
import ErrorBoundary from '@/components/layout/ErrorBoundary'
import { LoadingSpinner } from '@/components/ui'

const LoginPage = lazy(() => import('@/pages/LoginPage'))
const DashboardPage = lazy(() => import('@/pages/DashboardPage'))
const ZoneDetailsPage = lazy(() => import('@/pages/ZoneDetailsPage'))
const VolunteerManagementPage = lazy(() => import('@/pages/VolunteerManagementPage'))
const ReportsUploadPage = lazy(() => import('@/pages/ReportsUploadPage'))
const CrisisMemoryPage = lazy(() => import('@/pages/CrisisMemoryPage'))
const AnalyticsPage = lazy(() => import('@/pages/AnalyticsPage'))
const Demo = lazy(() => import('@/components/demo').then(module => ({ default: module.Demo })))

const PageLoader = () => (
  <div className="flex h-[80vh] w-full items-center justify-center">
    <LoadingSpinner size="lg" className="text-amber-500" />
  </div>
)

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/demo" element={<Demo />} />
      <Route
        path="/*"
        element={
          <ProtectedRoute>
            <AppLayout>
              <Routes>
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/zones" element={<ZoneDetailsPage />} />
                <Route path="/zones/:id" element={<ZoneDetailsPage />} />
                <Route path="/volunteers" element={<VolunteerManagementPage />} />
                <Route path="/reports" element={<ReportsUploadPage />} />
                <Route path="/crisis-memory" element={<CrisisMemoryPage />} />
                <Route path="/analytics" element={<AnalyticsPage />} />
                <Route path="*" element={<Navigate to="/dashboard" replace />} />
              </Routes>
            </AppLayout>
          </ProtectedRoute>
        }
      />
    </Routes>
  )
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <Router>
          <Suspense fallback={<PageLoader />}>
            <AppRoutes />
          </Suspense>
        </Router>
      </AuthProvider>
    </ErrorBoundary>
  )
}
