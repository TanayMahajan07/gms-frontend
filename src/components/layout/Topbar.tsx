import { Menu, Building2, Calendar } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { formatDate, todayISO } from '../../utils/format'

const ROUTE_TITLES: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/members': 'Members',
  '/plans': 'Membership Plans',
  '/memberships': 'Memberships',
  '/payments': 'Payments',
  '/reports': 'Reports & Analytics',
  '/settings': 'Gym Settings',
  '/profile': 'My Profile',
  '/superadmin/gyms': 'Gyms & Owners',
}

export function Topbar({ onMenuClick }: { onMenuClick: () => void }) {
  const { pathname } = useLocation()
  const { user, gym, dateFormat, currency } = useAuth()
  const title = ROUTE_TITLES[pathname] || 'Gym Management'

  return (
    <header className="no-print sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200/80 bg-white/85 px-4 backdrop-blur-md sm:px-6 lg:px-8">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          className="rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 lg:hidden"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div>
          <p className="text-sm font-semibold text-slate-900">{title}</p>
          <p className="hidden text-[11px] text-slate-500 sm:block">
            Welcome back, {user?.fullName || user?.username}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        {gym && (
          <div className="hidden items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600 md:flex">
            <Building2 className="h-3.5 w-3.5 text-emerald-600" />
            <span>{gym.gymName}</span>
            <span className="text-slate-300">•</span>
            <span className="font-semibold text-slate-700">{currency}</span>
          </div>
        )}
        <div className="hidden items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600 tabular-nums sm:flex">
          <Calendar className="h-3.5 w-3.5 text-slate-400" />
          <span>{formatDate(todayISO(), dateFormat)}</span>
        </div>
      </div>
    </header>
  )
}
