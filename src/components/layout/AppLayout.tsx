import { useState } from 'react'
import { Link, Outlet } from 'react-router-dom'
import { AlertTriangle, Clock } from 'lucide-react'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'
import { useAuth } from '../../context/AuthContext'

export function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { isSuperAdmin, subscriptionStatus } = useAuth()

  const showGraceBanner =
    !isSuperAdmin && subscriptionStatus?.status === 'GRACE_PERIOD'
  const showExpiringBanner =
    !isSuperAdmin && subscriptionStatus?.status === 'EXPIRING_SOON'

  return (
    <div className="min-h-screen bg-[#f6f7f9]">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex min-h-screen flex-col lg:pl-64">
        <Topbar onMenuClick={() => setSidebarOpen(true)} />

        {showGraceBanner && subscriptionStatus && (
          <div className="border-b border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-800 sm:px-6 lg:px-8">
            <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-medium">
                <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
                <span>
                  Your subscription expired on <strong>{subscriptionStatus.endDate}</strong>. You
                  are in a <strong>3-day read-only grace period</strong> (
                  {subscriptionStatus.graceDaysRemaining} day(s) left). Creating or editing records
                  is paused.
                </span>
              </div>
              <Link
                to="/renew"
                className="rounded-md bg-rose-600 px-3 py-1 text-[11px] font-semibold text-white hover:bg-rose-700"
              >
                Renew Now
              </Link>
            </div>
          </div>
        )}

        {showExpiringBanner && subscriptionStatus && (
          <div className="border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900 sm:px-6 lg:px-8">
            <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-medium">
                <Clock className="h-4 w-4 shrink-0 text-amber-600" />
                <span>
                  Your <strong>{subscriptionStatus.planName}</strong> subscription expires in{' '}
                  <strong>{subscriptionStatus.daysLeft} day(s)</strong> (on{' '}
                  {subscriptionStatus.endDate}).
                </span>
              </div>
              <Link
                to="/renew"
                className="rounded-md bg-amber-600 px-3 py-1 text-[11px] font-semibold text-white hover:bg-amber-700"
              >
                Renew Now
              </Link>
            </div>
          </div>
        )}

        <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
