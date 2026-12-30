import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Users,
  Clock,
  AlertCircle,
  Wallet,
  RefreshCw,
  UserPlus,
  CreditCard,
  ReceiptIndianRupee,
  BarChart3,
  CheckCircle2,
} from 'lucide-react'
import { dashboardApi } from '../api/dashboardApi'
import { getErrorMessage } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { PageHeader } from '../components/ui/PageHeader'
import { StatCard } from '../components/ui/StatCard'
import { Card, CardHeader } from '../components/ui/Card'
import { Badge, StatusBadge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { EmptyState } from '../components/ui/EmptyState'
import { PageLoader } from '../components/ui/Spinner'
import {
  MembershipRenewModal,
  type RenewableMembershipInfo,
} from '../components/memberships/MembershipRenewModal'
import { formatCurrency, formatDate } from '../utils/format'
import type { DashboardMembershipItem, DashboardResponse } from '../types'

export function DashboardPage() {
  const { currency, dateFormat } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()

  const [data, setData] = useState<DashboardResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [activeTab, setActiveTab] = useState<'expiring' | 'expired'>('expiring')
  const [renewTarget, setRenewTarget] = useState<RenewableMembershipInfo | null>(null)

  const loadDashboard = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await dashboardApi.getDashboard()
      setData(res)
    } catch (err) {
      const msg = getErrorMessage(err)
      setError(msg)
      toast.error('Failed to load dashboard', msg)
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    void loadDashboard()
  }, [loadDashboard])

  const openRenew = (item: DashboardMembershipItem) => {
    setRenewTarget({
      membershipId: item.membershipId,
      membershipCode: item.membershipCode,
      memberName: item.memberName,
      planName: item.planName,
      endDate: item.endDate,
    })
  }

  if (loading && !data) {
    return <PageLoader label="Loading dashboard metrics..." />
  }

  const summary = data?.summary ?? {
    activeCount: 0,
    expiringSoonCount: 0,
    expiredNeedingRenewCount: 0,
    outstandingCount: 0,
    outstandingAmount: 0,
    expiryHorizonDays: 30,
  }

  const rows =
    activeTab === 'expiring' ? data?.expiringSoon ?? [] : data?.expiredNeedingRenew ?? []

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        subtitle={`Real-time snapshot of memberships, renewals within ${summary.expiryHorizonDays} days, and pending dues.`}
        actions={
          <>
            <Button
              variant="outline"
              leftIcon={<RefreshCw className="h-4 w-4" />}
              onClick={loadDashboard}
              loading={loading}
            >
              Refresh
            </Button>
            <Button
              leftIcon={<UserPlus className="h-4 w-4" />}
              onClick={() => navigate('/members?new=1')}
            >
              Add Member
            </Button>
          </>
        }
      />

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Active Memberships"
          value={summary.activeCount}
          hint="Currently valid plans"
          icon={<Users className="h-5 w-5" />}
          tone="emerald"
          onClick={() => navigate('/memberships?status=ACTIVE')}
        />
        <StatCard
          label="Expiring Soon"
          value={summary.expiringSoonCount}
          hint={`Within next ${summary.expiryHorizonDays} days`}
          icon={<Clock className="h-5 w-5" />}
          tone="amber"
          onClick={() => setActiveTab('expiring')}
        />
        <StatCard
          label="Expired / Need Renewal"
          value={summary.expiredNeedingRenewCount}
          hint="Follow up to retain members"
          icon={<AlertCircle className="h-5 w-5" />}
          tone="rose"
          onClick={() => setActiveTab('expired')}
        />
        <StatCard
          label="Outstanding Dues"
          value={formatCurrency(summary.outstandingAmount, currency)}
          hint={`${summary.outstandingCount} membership${summary.outstandingCount === 1 ? '' : 's'} with balance`}
          icon={<Wallet className="h-5 w-5" />}
          tone="sky"
          onClick={() => navigate('/reports')}
        />
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          {
            label: 'Register Member',
            desc: 'Add a new member profile',
            icon: UserPlus,
            to: '/members?new=1',
          },
          {
            label: 'Assign Membership',
            desc: 'Enroll member into a plan',
            icon: CreditCard,
            to: '/memberships?new=1',
          },
          {
            label: 'Record Payment',
            desc: 'Collect fees & print receipt',
            icon: ReceiptIndianRupee,
            to: '/payments?new=1',
          },
          {
            label: 'View Reports',
            desc: 'Revenue & method breakdown',
            icon: BarChart3,
            to: '/reports',
          },
        ].map(({ label, desc, icon: Icon, to }) => (
          <button
            key={label}
            type="button"
            onClick={() => navigate(to)}
            className="group flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 text-left transition hover:border-emerald-300 hover:bg-emerald-50/30"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600 transition group-hover:bg-emerald-600 group-hover:text-white">
              <Icon className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900">{label}</p>
              <p className="truncate text-[11px] text-slate-500">{desc}</p>
            </div>
          </button>
        ))}
      </div>

      {/* Actionable Renewal Queues */}
      <Card>
        <CardHeader
          title="Renewal Action Center"
          subtitle="Follow up with expiring and expired members right from here."
          action={
            <div className="inline-flex rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setActiveTab('expiring')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  activeTab === 'expiring'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Expiring Soon ({data?.expiringSoon.length ?? 0})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('expired')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  activeTab === 'expired'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Expired ({data?.expiredNeedingRenew.length ?? 0})
              </button>
            </div>
          }
        />

        {rows.length === 0 ? (
          <EmptyState
            icon={<CheckCircle2 className="h-6 w-6 text-emerald-500" />}
            title={
              activeTab === 'expiring'
                ? 'No memberships expiring soon'
                : 'No expired memberships pending renewal'
            }
            description={
              activeTab === 'expiring'
                ? `All active plans are valid beyond ${summary.expiryHorizonDays} days.`
                : 'Great job! Every expired member has already been renewed.'
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/70 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3">Member</th>
                  <th className="px-5 py-3">Membership / Plan</th>
                  <th className="px-5 py-3">End Date</th>
                  <th className="px-5 py-3">{activeTab === 'expiring' ? 'Days Left' : 'Status'}</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((item) => (
                  <tr key={item.membershipId} className="transition hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-900">{item.memberName}</p>
                      <p className="text-xs text-slate-500 tabular-nums">{item.memberCode}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-slate-800">{item.planName}</p>
                      <p className="text-xs text-slate-500 tabular-nums">{item.membershipCode}</p>
                    </td>
                    <td className="px-5 py-3.5 text-slate-700 tabular-nums">
                      {formatDate(item.endDate, dateFormat)}
                    </td>
                    <td className="px-5 py-3.5">
                      {activeTab === 'expiring' ? (
                        <Badge
                          tone={
                            (item.daysLeft ?? 99) <= 3
                              ? 'rose'
                              : (item.daysLeft ?? 99) <= 7
                                ? 'amber'
                                : 'sky'
                          }
                          dot
                        >
                          {item.daysLeft === 0
                            ? 'Expires Today'
                            : `${item.daysLeft} day${item.daysLeft === 1 ? '' : 's'} left`}
                        </Badge>
                      ) : (
                        <StatusBadge status={item.membershipStatus} />
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                        onClick={() => openRenew(item)}
                      >
                        Renew
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <MembershipRenewModal
        open={Boolean(renewTarget)}
        source={renewTarget}
        onClose={() => setRenewTarget(null)}
        onRenewed={() => {
          void loadDashboard()
        }}
      />
    </div>
  )
}
