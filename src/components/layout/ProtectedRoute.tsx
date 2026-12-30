import React from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

export function ProtectedRoute({
  children,
  requireGym = false,
  requireSuperAdmin = false,
  allowExpired = false,
}: {
  children: React.ReactNode
  requireGym?: boolean
  requireSuperAdmin?: boolean
  allowExpired?: boolean
}) {
  const { isAuthenticated, isSuperAdmin, hasGym, isSubscriptionExpired, subscriptionStatus } = useAuth()
  const location = useLocation()

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  if (requireSuperAdmin && !isSuperAdmin) {
    return <Navigate to={hasGym ? '/dashboard' : '/profile'} replace />
  }

  if (requireGym && !hasGym) {
    return <Navigate to={isSuperAdmin ? '/superadmin/gyms' : '/profile'} replace />
  }

  if (requireGym && !isSuperAdmin && subscriptionStatus?.status === 'NONE' && !allowExpired) {
    return (
      <Navigate
        to="/subscribe"
        replace
        state={{ message: 'No subscription found for your gym. Please subscribe to continue.' }}
      />
    )
  }

  if (requireGym && !isSuperAdmin && isSubscriptionExpired && !allowExpired) {
    return <Navigate to="/renew" replace />
  }

  return <>{children}</>
}
