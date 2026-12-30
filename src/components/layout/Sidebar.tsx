import React from 'react'
import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  Users,
  Layers,
  CreditCard,
  ReceiptIndianRupee,
  BarChart3,
  Settings,
  UserCircle2,
  Building2,
  Dumbbell,
  X,
  LogOut,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { getInitials } from '../../utils/format'

interface NavItem {
  to: string
  label: string
  icon: React.ComponentType<{ className?: string }>
}

interface NavSection {
  title: string
  items: NavItem[]
}

export function Sidebar({
  open,
  onClose,
}: {
  open: boolean
  onClose: () => void
}) {
  const { user, gym, isSuperAdmin, hasGym, logout } = useAuth()

  const sections: NavSection[] = []

  if (isSuperAdmin && !hasGym) {
    sections.push({
      title: 'Platform',
      items: [{ to: '/superadmin/gyms', label: 'Gyms & Owners', icon: Building2 }],
    })
  } else {
    sections.push(
      {
        title: 'Overview',
        items: [{ to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard }],
      },
      {
        title: 'Management',
        items: [
          { to: '/members', label: 'Members', icon: Users },
          { to: '/plans', label: 'Plans', icon: Layers },
          { to: '/memberships', label: 'Memberships', icon: CreditCard },
          { to: '/payments', label: 'Payments', icon: ReceiptIndianRupee },
        ],
      },
      {
        title: 'Analytics',
        items: [{ to: '/reports', label: 'Reports', icon: BarChart3 }],
      },
    )
    if (isSuperAdmin) {
      sections.push({
        title: 'Platform',
        items: [{ to: '/superadmin/gyms', label: 'Gyms & Owners', icon: Building2 }],
      })
    }
  }

  const accountItems: NavItem[] = []
  if (hasGym) {
    accountItems.push({ to: '/settings', label: 'Gym Settings', icon: Settings })
  }
  accountItems.push({ to: '/profile', label: 'My Profile', icon: UserCircle2 })
  sections.push({ title: 'Account', items: accountItems })

  const content = (
    <div className="flex h-full flex-col bg-slate-950 text-slate-300">
      {/* Brand */}
      <div className="flex h-16 items-center justify-between border-b border-slate-800/80 px-5">
        <div className="flex min-w-0 items-center gap-3">
          {gym?.logo ? (
            <img
              src={gym.logo}
              alt={gym.gymName}
              className="h-9 w-9 shrink-0 rounded-xl object-cover ring-1 ring-white/10"
            />
          ) : (
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 text-white shadow-lg shadow-emerald-500/20">
              <Dumbbell className="h-5 w-5" />
            </div>
          )}
          <div className="min-w-0">
            <p className="truncate text-sm font-bold tracking-tight text-white">
              {gym?.gymName || 'PulseGMS'}
            </p>
            <p className="truncate text-[11px] font-medium text-emerald-400">
              {gym?.gymCode || (isSuperAdmin ? 'Platform Admin' : 'Gym Management')}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
        {sections.map((section) => (
          <div key={section.title}>
            <p className="mb-2 px-3 text-[10px] font-semibold tracking-widest text-slate-500 uppercase">
              {section.title}
            </p>
            <div className="space-y-1">
              {section.items.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                      isActive
                        ? 'bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/25'
                        : 'text-slate-400 hover:bg-slate-800/70 hover:text-white'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon
                        className={`h-4.5 w-4.5 shrink-0 transition ${
                          isActive
                            ? 'text-emerald-400'
                            : 'text-slate-500 group-hover:text-slate-300'
                        }`}
                      />
                      <span className="truncate">{label}</span>
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      {/* User footer */}
      <div className="border-t border-slate-800/80 p-3">
        <div className="flex items-center gap-3 rounded-xl bg-slate-900/90 p-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/20 text-xs font-bold text-emerald-300">
            {getInitials(user?.fullName || user?.username)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-white">
              {user?.fullName || user?.username}
            </p>
            <p className="truncate text-[10px] font-medium tracking-wide text-slate-400">
              {user?.role?.replace('_', ' ')}
            </p>
          </div>
          <button
            type="button"
            onClick={logout}
            title="Sign out"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-500/15 hover:text-rose-400"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="no-print hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64">
        {content}
      </aside>

      {/* Mobile drawer */}
      {open && (
        <div className="no-print fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-[2px]"
            onClick={onClose}
          />
          <aside className="relative z-10 w-64 max-w-[82vw] shadow-2xl">{content}</aside>
        </div>
      )}
    </>
  )
}
