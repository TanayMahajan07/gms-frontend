import { useEffect, useState } from 'react'
import {
  Building2,
  CheckCircle2,
  Clock,
  IndianRupee,
  KeyRound,
  Power,
  ReceiptText,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react'
import { superAdminApi } from '../api/superAdminApi'
import { getErrorMessage } from '../api/client'
import { useToast } from '../context/ToastContext'
import { PageHeader } from '../components/ui/PageHeader'
import { Card, CardHeader } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { StatCard } from '../components/ui/StatCard'
import { PageLoader } from '../components/ui/Spinner'
import { EmptyState } from '../components/ui/EmptyState'
import { Modal } from '../components/ui/Modal'
import type { SuperAdminDashboardResponse, SuperAdminGymSummaryResponse } from '../types'

function formatINR(amount: number | null | undefined) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(amount || 0))
}

function statusBadge(status: string) {
  switch (status) {
    case 'ACTIVE':
      return (
        <Badge tone="emerald" dot>
          Active
        </Badge>
      )
    case 'EXPIRING_SOON':
      return (
        <Badge tone="amber" dot>
          Expiring Soon
        </Badge>
      )
    case 'GRACE_PERIOD':
      return (
        <Badge tone="amber" dot>
          Grace (Read-Only)
        </Badge>
      )
    case 'EXPIRED':
      return (
        <Badge tone="rose" dot>
          Expired
        </Badge>
      )
    default:
      return <Badge tone="slate">No Plan</Badge>
  }
}

export function SuperAdminGymsPage() {
  const toast = useToast()
  const [data, setData] = useState<SuperAdminDashboardResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [activeTab, setActiveTab] = useState<'gyms' | 'transactions'>('gyms')
  const [selectedGym, setSelectedGym] = useState<SuperAdminGymSummaryResponse | null>(null)
  const [togglingGymId, setTogglingGymId] = useState<number | null>(null)

  const handleToggleGymStatus = async (gym: SuperAdminGymSummaryResponse) => {
    const nextStatus = gym.gymStatus === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE'
    setTogglingGymId(gym.gymId)
    try {
      await superAdminApi.updateGymStatus(gym.gymId, nextStatus)
      setData((prev) =>
        prev
          ? {
              ...prev,
              gyms: prev.gyms.map((item) =>
                item.gymId === gym.gymId ? { ...item, gymStatus: nextStatus } : item,
              ),
            }
          : prev,
      )
      toast.success(
        `Gym ${nextStatus === 'ACTIVE' ? 'activated' : 'deactivated'}`,
        `${gym.gymName} is now ${nextStatus}.`,
      )
    } catch (err) {
      toast.error('Failed to update gym status', getErrorMessage(err))
    } finally {
      setTogglingGymId(null)
    }
  }

  const selectedGymTransactions =
    selectedGym && data
      ? data.subscriptions.filter((s) => s.gymId === selectedGym.gymId)
      : []

  const loadOverview = async () => {
    setLoading(true)
    setError('')
    try {
      const res = await superAdminApi.getOverview()
      setData(res)
    } catch (err) {
      const msg = getErrorMessage(err, 'Could not load subscribed gyms.')
      setError(msg)
      toast.error('Failed to load overview', msg)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadOverview()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="space-y-6">
      <PageHeader
        title="Subscribed Gyms & Revenue"
        subtitle="Read-only Super Admin view of all subscribed gyms, owner details, plans, and payments."
        actions={
          <div className="flex items-center gap-2">
            <Badge tone="indigo">
              <ShieldCheck className="h-3.5 w-3.5" />
              SUPER ADMIN
            </Badge>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
              onClick={() => void loadOverview()}
              loading={loading}
            >
              Refresh
            </Button>
          </div>
        }
      />

      {loading && !data ? (
        <Card>
          <PageLoader label="Loading subscribed gyms & subscription revenue..." />
        </Card>
      ) : error && !data ? (
        <Card className="p-8 text-center text-sm font-medium text-rose-700">{error}</Card>
      ) : data ? (
        <>
          {/* KPI Summary Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <StatCard
              label="Total Revenue"
              value={formatINR(data.totalRevenue)}
              hint={`${data.totalSubscriptions} subscription(s)`}
              icon={<IndianRupee className="h-5 w-5" />}
              tone="emerald"
            />
            <StatCard
              label="Total Gyms"
              value={data.totalGyms}
              hint="Registered on platform"
              icon={<Building2 className="h-5 w-5" />}
              tone="slate"
            />
            <StatCard
              label="Active"
              value={data.activeGyms}
              hint="Valid subscriptions"
              icon={<CheckCircle2 className="h-5 w-5" />}
              tone="emerald"
            />
            <StatCard
              label="Expiring / Grace"
              value={data.expiringSoonGyms + data.gracePeriodGyms}
              hint={`${data.gracePeriodGyms} in read-only grace`}
              icon={<Clock className="h-5 w-5" />}
              tone="amber"
            />
            <StatCard
              label="Expired"
              value={data.expiredGyms}
              hint="Blocked until renewal"
              icon={<ShieldAlert className="h-5 w-5" />}
              tone="rose"
            />
          </div>

          {/* Info note about self-serve onboarding */}
          <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-3 text-xs text-indigo-900">
            Gym creation is restricted to self-serve onboarding via <strong>/subscribe</strong>.
            Super Admin accounts have full visibility into all subscribed gyms and subscription
            revenue below.
          </div>

          {/* Tab switch */}
          <div className="flex items-center gap-2 border-b border-slate-200">
            <button
              type="button"
              onClick={() => setActiveTab('gyms')}
              className={`border-b-2 px-4 py-2.5 text-xs font-semibold transition ${
                activeTab === 'gyms'
                  ? 'border-emerald-600 text-emerald-700'
                  : 'border-transparent text-slate-500 hover:text-slate-700'
              }`}
            >
              Subscribed Gyms ({data.gyms.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('transactions')}
              className={`border-b-2 px-4 py-2.5 text-xs font-semibold transition ${
                activeTab === 'transactions'
                  ? 'border-emerald-600 text-emerald-700'
                  : 'border-transparent text-slate-500 hover:text-slate-700'
              }`}
            >
              Payment &amp; Renewal History ({data.subscriptions.length})
            </button>
          </div>

          {activeTab === 'gyms' ? (
            <Card>
              <CardHeader
                title="All Subscribed Gyms"
                subtitle="Latest plan, validity window, owner contact, and total amount collected per gym."
              />
              {data.gyms.length === 0 ? (
                <div className="p-6">
                  <EmptyState
                    icon={<Building2 className="h-6 w-6" />}
                    title="No gyms registered yet"
                    description="Gyms will appear here automatically after subscribing through /subscribe."
                  />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50/80 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                      <tr>
                        <th className="px-5 py-3">Gym</th>
                        <th className="px-5 py-3">Owner / Admin</th>
                        <th className="px-5 py-3">Plan</th>
                        <th className="px-5 py-3">Validity</th>
                        <th className="px-5 py-3">Latest Paid</th>
                        <th className="px-5 py-3">Total Paid</th>
                        <th className="px-5 py-3">Subscription Status</th>
                        <th className="px-5 py-3">Gym Status</th>
                        <th className="px-5 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data.gyms.map((g) => (
                        <tr key={g.gymId} className="hover:bg-slate-50/60">
                          <td className="px-5 py-3.5">
                            <p className="font-semibold text-slate-900">{g.gymName}</p>
                            <p className="text-xs text-slate-500">
                              <span className="font-mono">{g.gymCode}</span>
                              {g.city ? ` • ${g.city}` : ''}
                              {g.state ? `, ${g.state}` : ''}
                            </p>
                          </td>
                          <td className="px-5 py-3.5">
                            <p className="text-xs font-semibold text-slate-800">
                              {g.adminFullName || '—'}
                            </p>
                            <p className="text-xs text-slate-500">
                              {g.adminUsername ? `@${g.adminUsername}` : ''}
                              {g.adminEmail ? ` • ${g.adminEmail}` : ''}
                            </p>
                            {g.adminMobile && (
                              <p className="text-[11px] text-slate-400">{g.adminMobile}</p>
                            )}
                          </td>
                          <td className="px-5 py-3.5">
                            <p className="text-xs font-semibold text-slate-800">
                              {g.latestPlanName || '—'}
                            </p>
                            {g.bypass ? (
                              <span className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-medium text-amber-700">
                                <KeyRound className="h-3 w-3" /> Bypass
                              </span>
                            ) : (
                              g.paymentMethod && (
                                <p className="text-[11px] text-slate-500">{g.paymentMethod}</p>
                              )
                            )}
                          </td>
                          <td className="px-5 py-3.5 text-xs text-slate-600 tabular-nums">
                            {g.startDate && g.endDate ? (
                              <>
                                <p>{g.startDate}</p>
                                <p className="font-medium text-slate-800">to {g.endDate}</p>
                                {g.daysLeft !== null && (
                                  <p className="text-[11px] text-slate-400">
                                    {g.daysLeft >= 0
                                      ? `${g.daysLeft} day(s) left`
                                      : `${Math.abs(g.daysLeft)} day(s) overdue`}
                                  </p>
                                )}
                              </>
                            ) : (
                              '—'
                            )}
                          </td>
                          <td className="px-5 py-3.5 text-xs font-semibold text-slate-800 tabular-nums">
                            {formatINR(g.latestAmountPaid)}
                          </td>
                          <td className="px-5 py-3.5">
                            <p className="text-xs font-bold text-emerald-700 tabular-nums">
                              {formatINR(g.totalAmountPaid)}
                            </p>
                            <p className="text-[11px] text-slate-400">
                              {g.subscriptionCount} txn(s)
                            </p>
                          </td>
                          <td className="px-5 py-3.5">{statusBadge(g.subscriptionStatus)}</td>
                          <td className="px-5 py-3.5">
                            {g.gymStatus === 'ACTIVE' ? (
                              <Badge tone="emerald" dot>
                                Active
                              </Badge>
                            ) : (
                              <Badge tone="rose" dot>
                                Inactive
                              </Badge>
                            )}
                          </td>
                          <td className="px-5 py-3.5">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                disabled={togglingGymId === g.gymId}
                                onClick={() => void handleToggleGymStatus(g)}
                                title={
                                  g.gymStatus === 'ACTIVE' ? 'Deactivate gym' : 'Activate gym'
                                }
                                aria-label={
                                  g.gymStatus === 'ACTIVE' ? 'Deactivate gym' : 'Activate gym'
                                }
                                className={`inline-flex h-8 w-8 items-center justify-center rounded-full ring-1 transition hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-50 disabled:hover:translate-y-0 ${
                                  g.gymStatus === 'ACTIVE'
                                    ? 'bg-rose-50 text-rose-700 ring-rose-200/80 hover:bg-rose-600 hover:text-white hover:ring-rose-600'
                                    : 'bg-emerald-50 text-emerald-700 ring-emerald-200/80 hover:bg-emerald-600 hover:text-white hover:ring-emerald-600'
                                }`}
                              >
                                <Power className={`h-3.5 w-3.5 ${togglingGymId === g.gymId ? 'animate-spin' : ''}`} />
                              </button>
                              <button
                                type="button"
                                onClick={() => setSelectedGym(g)}
                                title="View all transactions"
                                aria-label="View all transactions"
                                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200/80 transition hover:-translate-y-0.5 hover:bg-indigo-600 hover:text-white hover:ring-indigo-600 active:translate-y-0"
                              >
                                <ReceiptText className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          ) : (
            <Card>
              <CardHeader
                title="All Subscription Payments & Renewals"
                subtitle="Complete transaction ledger across all gyms (including secret code bypasses)."
              />
              {data.subscriptions.length === 0 ? (
                <div className="p-6">
                  <EmptyState
                    icon={<IndianRupee className="h-6 w-6" />}
                    title="No subscription transactions yet"
                    description="Completed subscriptions and renewals will appear here."
                  />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50/80 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                      <tr>
                        <th className="px-5 py-3">Gym</th>
                        <th className="px-5 py-3">Plan</th>
                        <th className="px-5 py-3">Amount</th>
                        <th className="px-5 py-3">Method &amp; Ref</th>
                        <th className="px-5 py-3">Period</th>
                        <th className="px-5 py-3">Subscription Status</th>
                        <th className="px-5 py-3">Gym Status</th>
                        <th className="px-5 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data.subscriptions.map((s) => (
                        <tr key={s.id} className="hover:bg-slate-50/60">
                          <td className="px-5 py-3.5">
                            <p className="text-xs font-semibold text-slate-900">{s.gymName}</p>
                            <p className="font-mono text-[11px] text-slate-500">{s.gymCode}</p>
                          </td>
                          <td className="px-5 py-3.5 text-xs font-medium text-slate-800">
                            {s.planName}
                          </td>
                          <td className="px-5 py-3.5 text-xs font-bold text-emerald-700 tabular-nums">
                            {formatINR(s.amountPaid)}
                          </td>
                          <td className="px-5 py-3.5">
                            <p className="text-xs font-medium text-slate-800">
                              {s.bypass ? 'BYPASS CODE' : s.paymentMethod}
                            </p>
                            <p className="font-mono text-[11px] text-slate-400">
                              {s.paymentReference || '—'}
                            </p>
                          </td>
                          <td className="px-5 py-3.5 text-xs text-slate-600 tabular-nums">
                            {s.startDate && s.endDate ? `${s.startDate} → ${s.endDate}` : '—'}
                          </td>
                          <td className="px-5 py-3.5">{statusBadge(s.status)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          )}
        </>
      ) : null}

      {/* Selected Gym Transactions Modal */}
      <Modal
        open={Boolean(selectedGym)}
        onClose={() => setSelectedGym(null)}
        title={selectedGym ? `${selectedGym.gymName} — Transactions` : 'Transactions'}
        subtitle={
          selectedGym
            ? `${selectedGym.gymCode} • Total Paid: ${formatINR(selectedGym.totalAmountPaid)} (${selectedGymTransactions.length} txn(s))`
            : undefined
        }
        size="xl"
      >
        {selectedGym && selectedGymTransactions.length === 0 ? (
          <EmptyState
            icon={<ReceiptText className="h-6 w-6" />}
            title="No transactions found"
            description="This gym has no recorded subscription payments or renewals yet."
          />
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/80 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-3">Plan</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Method &amp; Ref</th>
                  <th className="px-4 py-3">Period</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {selectedGymTransactions.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3 text-xs font-semibold text-slate-800">
                      {s.planName}
                    </td>
                    <td className="px-4 py-3 text-xs font-bold text-emerald-700 tabular-nums">
                      {formatINR(s.amountPaid)}
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-xs font-medium text-slate-800">
                        {s.bypass ? 'BYPASS CODE' : s.paymentMethod}
                      </p>
                      <p className="font-mono text-[11px] text-slate-400">
                        {s.paymentReference || '—'}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 tabular-nums">
                      {s.startDate && s.endDate ? `${s.startDate} → ${s.endDate}` : '—'}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500 tabular-nums">
                      {s.createdAt ? new Date(s.createdAt).toLocaleDateString('en-IN') : '—'}
                    </td>
                    <td className="px-4 py-3">{statusBadge(s.status)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Modal>
    </div>
  )
}
