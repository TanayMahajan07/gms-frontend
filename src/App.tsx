import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { ToastProvider } from './context/ToastContext'
import { AppLayout } from './components/layout/AppLayout'
import { ProtectedRoute } from './components/layout/ProtectedRoute'
import { LoginPage } from './pages/LoginPage'
import { SignupPage } from './pages/SignupPage'
import { SubscriptionPage } from './pages/SubscriptionPage'
import { RenewSubscriptionPage } from './pages/RenewSubscriptionPage'
import { DashboardPage } from './pages/DashboardPage'
import { MembersPage } from './pages/MembersPage'
import { PlansPage } from './pages/PlansPage'
import { MembershipsPage } from './pages/MembershipsPage'
import { PaymentsPage } from './pages/PaymentsPage'
import { ReportsPage } from './pages/ReportsPage'
import { GymSettingsPage } from './pages/GymSettingsPage'
import { ProfilePage } from './pages/ProfilePage'
import { SuperAdminGymsPage } from './pages/SuperAdminGymsPage'

function HomeRedirect() {
  const { isAuthenticated, isSuperAdmin, hasGym } = useAuth()
  if (!isAuthenticated) return <Navigate to="/login" replace />
  if (isSuperAdmin && !hasGym) return <Navigate to="/superadmin/gyms" replace />
  if (hasGym) return <Navigate to="/dashboard" replace />
  return <Navigate to="/profile" replace />
}

export function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/subscribe" element={<SubscriptionPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route
              path="/renew"
              element={
                <ProtectedRoute requireGym allowExpired>
                  <RenewSubscriptionPage />
                </ProtectedRoute>
              }
            />

            <Route
              element={
                <ProtectedRoute>
                  <AppLayout />
                </ProtectedRoute>
              }
            >
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute requireGym>
                    <DashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/members"
                element={
                  <ProtectedRoute requireGym>
                    <MembersPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/plans"
                element={
                  <ProtectedRoute requireGym>
                    <PlansPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/memberships"
                element={
                  <ProtectedRoute requireGym>
                    <MembershipsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/payments"
                element={
                  <ProtectedRoute requireGym>
                    <PaymentsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/reports"
                element={
                  <ProtectedRoute requireGym>
                    <ReportsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/settings"
                element={
                  <ProtectedRoute requireGym>
                    <GymSettingsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/superadmin/gyms"
                element={
                  <ProtectedRoute requireSuperAdmin>
                    <SuperAdminGymsPage />
                  </ProtectedRoute>
                }
              />
              <Route path="/profile" element={<ProfilePage />} />
            </Route>

            <Route path="/" element={<HomeRedirect />} />
            <Route path="*" element={<HomeRedirect />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  )
}

export default App
