import { useCallback, useEffect, useState } from 'react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts'
import {
  Download,
  RefreshCw,
  IndianRupee,
  Wallet,
  Users,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react'
import { reportApi } from '../api/reportApi'
import { getErrorMessage } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { PageHeader } from '../components/ui/PageHeader'
import { Card, CardHeader } from '../components/ui/Card'
import { StatCard } from '../components/ui/StatCard'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { EmptyState } from '../components/ui/EmptyState'
import { PageLoader } from '../components/ui/Spinner'
import { PaymentCreateModal } from '../components/payments/PaymentCreateModal'
import {
  daysAgoISO,
  exportToCsv,
  firstOfMonthISO,
  formatCurrency,
  formatDate,
  formatPaymentMethod,
  todayISO,
} from '../utils/format'
import type { ReportResponse } from '../types'

const PIE_COLORS = ['#10b981', '#0ea5e9', '#6366f1', '#f59e0b', '#64748b']

export function ReportsPage() {
  const { currency, dateFormat } = useAuth()
  const toast = useToast()

  const [from, setFrom] = useState(firstOfMonthISO())
  const [to, setTo] = useState(todayISO())
  const [report, setReport] = useState<ReportResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [collectMembershipId, setCollectMembershipId] = useState<number | null>(null)

  const loadReport = useCallback(
    async (nextFrom = from, nextTo = to) => {
      if (nextFrom && nextTo && nextFrom > nextTo) {
        toast.error('Invalid date range', 'From date must be on or before To date.')
        return
      }
      setLoading(true)
      try {
        const res = await reportApi.getReport(nextFrom, nextTo)
        setReport(res)
      } catch (err) {
        toast.error('Failed to load report', getErrorMessage(err))
      } finally {
        setLoading(false)
      }
    },
    [from, to, toast],
  )

  useEffect(() => {
    void loadReport(from, to)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const applyPreset = (presetFrom: string, presetTo: string) => {
    setFrom(presetFrom)
    setTo(presetTo)
    void loadReport(presetFrom, presetTo)
  }

  const handleExportOutstanding = () => {
    if (!report) return
    exportToCsv(
      `outstanding-dues-${report.from}-to-${report.to}.csv`,
      ['Membership Code', 'Member Code', 'Member Name', 'Amount Due', 'Amount Paid', 'Balance'],
      report.outstanding.map((o) => [
        o.membershipCode,
        o.memberCode,
        o.memberName,
        o.amountDue,
        o.amountPaid,
        o.balance,
      ]),
    )
    toast.success('CSV exported', 'Outstanding balances downloaded.')
  }

  if (loading && !report) {
    return <PageLoader label="Generating analytics report..." />
  }

  const dailyChartData = (report?.byDay ?? []).map((d) => ({
    label: formatDate(d.date, dateFormat),
    total: Number(d.total),
    count: d.count,
  }))

  const methodChartData = (report?.byMethod ?? []).map((m) => ({
    name: formatPaymentMethod(m.method),
    value: Number(m.total),
    count: m.count,
  }))

  const snapshot = report?.membershipSnapshot ?? {
    activeCount: 0,
    expiringSoonCount: 0,
    expiredNeedingRenewCount: 0,
    expiryHorizonDays: 30,
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports & Analytics"
        subtitle="Track fee collections, payment channels, and pending membership balances."
        actions={
          <Button
            variant="outline"
            leftIcon={<Download className="h-4 w-4" />}
            disabled={!report || report.outstanding.length === 0}
            onClick={handleExportOutstanding}
          >
            Export Dues CSV
          </Button>
        }
      />

      {/* Date Range Controls */}
      <Card className="p-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-wrap items-end gap-3">
            <div className="w-44">
              <Input
                label="From Date"
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
              />
            </div>
            <div className="w-44">
              <Input
                label="To Date"
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
              />
            </div>
            <Button
              onClick={() => void loadReport(from, to)}
              loading={loading}
              leftIcon={<RefreshCw className="h-4 w-4" />}
            >
              Apply Range
            </Button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              { label: 'This Month', from: firstOfMonthISO(), to: todayISO() },
              { label: 'Last 7 Days', from: daysAgoISO(6), to: todayISO() },
              { label: 'Last 30 Days', from: daysAgoISO(29), to: todayISO() },
              { label: 'Last 90 Days', from: daysAgoISO(89), to: todayISO() },
            ].map((preset) => (
              <Button
                key={preset.label}
                variant="outline"
                size="sm"
                onClick={() => applyPreset(preset.from, preset.to)}
              >
                {preset.label}
              </Button>
            ))}
          </div>
        </div>
      </Card>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Collected"
          value={formatCurrency(report?.collectionTotal, currency)}
          hint={`${formatDate(report?.from, dateFormat)} to ${formatDate(report?.to, dateFormat)}`}
          icon={<IndianRupee className="h-5 w-5" />}
          tone="emerald"
        />
        <StatCard
          label="Outstanding Dues"
          value={formatCurrency(report?.outstandingTotal, currency)}
          hint={`${report?.outstandingCount ?? 0} unpaid/partial memberships`}
          icon={<Wallet className="h-5 w-5" />}
          tone="amber"
        />
        <StatCard
          label="Active Memberships"
          value={snapshot.activeCount}
          hint={`${snapshot.expiringSoonCount} expiring in ${snapshot.expiryHorizonDays} days`}
          icon={<Users className="h-5 w-5" />}
          tone="sky"
        />
        <StatCard
          label="Expired / Unrenewed"
          value={snapshot.expiredNeedingRenewCount}
          hint="Follow-up opportunity"
          icon={<AlertCircle className="h-5 w-5" />}
          tone="rose"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title="Daily Collection Trend"
            subtitle="Total payments collected per day in the selected period."
          />
          <div className="p-5">
            {dailyChartData.length === 0 ? (
              <EmptyState
                icon={<IndianRupee className="h-6 w-6" />}
                title="No collections in this date range"
                description="Try widening the date range or record a payment."
              />
            ) : (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dailyChartData} margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 11, fill: '#64748b' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: '#64748b' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      formatter={(value: number) => [formatCurrency(value, currency), 'Collected']}
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #e2e8f0',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="total" fill="#10b981" radius={[8, 8, 0, 0]} maxBarSize={44} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="By Payment Method"
            subtitle="Distribution across payment modes."
          />
          <div className="p-5">
            {methodChartData.length === 0 ? (
              <EmptyState
                icon={<Wallet className="h-6 w-6" />}
                title="No method data"
                description="Payments recorded in this range will appear here."
              />
            ) : (
              <>
                <div className="h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={methodChartData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={52}
                        outerRadius={80}
                        paddingAngle={3}
                      >
                        {methodChartData.map((_, idx) => (
                          <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value: number) => formatCurrency(value, currency)}
                        contentStyle={{
                          borderRadius: '12px',
                          border: '1px solid #e2e8f0',
                          fontSize: '12px',
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-4 space-y-2">
                  {methodChartData.map((m, idx) => (
                    <div key={m.name} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                        />
                        <span className="font-medium text-slate-700">{m.name}</span>
                        <span className="text-slate-400">({m.count})</span>
                      </div>
                      <span className="font-semibold text-slate-900 tabular-nums">
                        {formatCurrency(m.value, currency)}
                      </span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </Card>
      </div>

      {/* Outstanding Dues Table */}
      <Card>
        <CardHeader
          title="Outstanding Balances"
          subtitle="Memberships that still have an unpaid balance."
        />
        {(report?.outstanding ?? []).length === 0 ? (
          <EmptyState
            icon={<CheckCircle2 className="h-6 w-6 text-emerald-500" />}
            title="All caught up!"
            description="There are no outstanding membership balances."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/70 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3">Member</th>
                  <th className="px-5 py-3">Membership Code</th>
                  <th className="px-5 py-3">Amount Due</th>
                  <th className="px-5 py-3">Amount Paid</th>
                  <th className="px-5 py-3">Balance</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {report?.outstanding.map((item) => (
                  <tr key={item.membershipId} className="transition hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-900">{item.memberName}</p>
                      <p className="text-xs text-slate-500 tabular-nums">{item.memberCode}</p>
                    </td>
                    <td className="px-5 py-3.5 text-slate-700 tabular-nums">
                      {item.membershipCode}
                    </td>
                    <td className="px-5 py-3.5 text-slate-700 tabular-nums">
                      {formatCurrency(item.amountDue, currency)}
                    </td>
                    <td className="px-5 py-3.5 text-emerald-700 tabular-nums">
                      {formatCurrency(item.amountPaid, currency)}
                    </td>
                    <td className="px-5 py-3.5 font-bold text-amber-600 tabular-nums">
                      {formatCurrency(item.balance, currency)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        leftIcon={<Wallet className="h-3.5 w-3.5" />}
                        onClick={() => setCollectMembershipId(item.membershipId)}
                      >
                        Collect
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <PaymentCreateModal
        open={Boolean(collectMembershipId)}
        preselectedMembershipId={collectMembershipId}
        onClose={() => setCollectMembershipId(null)}
        onSaved={() => void loadReport(from, to)}
      />
    </div>
  )
}
