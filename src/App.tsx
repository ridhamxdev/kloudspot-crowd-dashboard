import { lazy } from 'react'
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router'
import { AuthProvider } from './auth/AuthContext'
import { RequireAuth } from './auth/RequireAuth'
import { AppLayout } from './components/layout/AppLayout'
import { DashboardProvider } from './dashboard/DashboardContext'
import { LiveProvider } from './live/LiveContext'
import { LoginPage } from './pages/LoginPage'

// Dashboard pages (and the charting library) load on demand, keeping the login screen light.
const OverviewPage = lazy(() => import('./pages/OverviewPage').then((m) => ({ default: m.OverviewPage })))
const EntriesPage = lazy(() => import('./pages/EntriesPage').then((m) => ({ default: m.EntriesPage })))

/** Providers that need a signed-in user: site/date filters and the live socket. */
function SignedInProviders() {
  return (
    <DashboardProvider>
      <LiveProvider>
        <Outlet />
      </LiveProvider>
    </DashboardProvider>
  )
}

/**
 * Route map
 *   /login     public
 *   /          Overview         (protected)
 *   /entries   Crowd Entries    (protected)
 */
export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<RequireAuth />}>
        <Route element={<SignedInProviders />}>
          <Route element={<AppLayout />}>
            <Route index element={<OverviewPage />} />
            <Route path="entries" element={<EntriesPage />} />
          </Route>
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  )
}
