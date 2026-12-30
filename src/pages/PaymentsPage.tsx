import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Plus, ReceiptIndianRupee, FileText, Wallet } from 'lucide-react'
import { paymentApi } from '../api/paymentApi'
import { memberApi } from '../api/memberApi'
import { getErrorMessage } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { PageHeader } from '../components/ui/PageHeader'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { SearchInput } from '../components/ui/SearchInput'
import { Select } from '../components/ui/Select'
import { Badge, StatusBadge } from '../components/ui/Badge'
import { Pagination } from '../components/ui/Pagination'
import { EmptyState } from '../components/ui/EmptyState'
import { SkeletonRows } from '../components/ui/Spinner'
import { MemberDetailModal } from '../components/members/MemberDetailModal'
import { PaymentCreateModal } from '../components/payments/PaymentCreateModal'
import { PaymentReceiptModal } from '../components/payments/PaymentReceiptModal'
import { formatCurrency, formatDate, formatPaymentMethod } from '../utils/format'
import type { MemberResponse, PageResponse, PaymentResponse } from '../types'

const PAGE_SIZE = 10

export function PaymentsPage() {
  const { currency, dateFormat } = useAuth()
  const toast = useToast()
  const [searchParams, setSearchParams] = useSearchParams()

  const [pageData, setPageData] = useState<PageResponse<PaymentResponse> | null>(null)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(0)

  const [createOpen, setCreateOpen] = useState(false)
  const [payMembershipId, setPayMembershipId] = useState<number | null>(null)
  const [receiptPayment, setReceiptPayment] = useState<PaymentResponse | null>(null)
  const [viewingMember, setViewingMember] = useState<MemberResponse | null>(null)

  const handleOpenMember = async (memberId: number) => {
    try {
      const member = await memberApi.getById(memberId)
      setViewingMember(member)
    } catch (err) {
      toast.error('Failed to load member profile', getErrorMessage(err))
    }
  }

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setCreateOpen(true)
      searchParams.delete('new')
      setSearchParams(searchParams, { replace: true })
    }
  }, [searchParams, setSearchParams])

  useEffect(() => {
    const t = window.setTimeout(() => {
      setDebouncedSearch(search.trim())
      setPage(0)
    }, 300)
    return () => window.clearTimeout(t)
  }, [search])

  const loadPayments = useCallback(async () => {
    setLoading(true)
    try {
      const res = await paymentApi.search({
        search: debouncedSearch || undefined,
        status: statusFilter || undefined,
        page,
        size: PAGE_SIZE,
        sort: 'id,desc',
      })
      setPageData(res)
    } catch (err) {
      toast.error('Failed to load payments', getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [debouncedSearch, statusFilter, page, toast])

  useEffect(() => {
    void loadPayments()
  }, [loadPayments])

  const payments = pageData?.content ?? []

  return (
    <div className="space-y-6">
      <PageHeader
        title="Payments"
        subtitle="Record membership fee collections, track partial balances, and print receipts."
        actions={
          <Button
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={() => setCreateOpen(true)}
          >
            Record Payment
          </Button>
        }
      />

      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search by receipt, member, or reference..."
            className="w-full sm:max-w-xs"
          />
          <div className="w-full sm:w-44">
            <Select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value)
                setPage(0)
              }}
              options={[
                { label: 'All Statuses', value: '' },
                { label: 'Paid', value: 'PAID' },
                { label: 'Partial', value: 'PARTIAL' },
                { label: 'Pending', value: 'PENDING' },
                { label: 'Refunded', value: 'REFUNDED' },
                { label: 'Cancelled', value: 'CANCELLED' },
              ]}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50/70 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
              <tr>
                <th className="px-5 py-3">Receipt Ref</th>
                <th className="px-5 py-3">Member / Membership</th>
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3">Method</th>
                <th className="px-5 py-3">Amount</th>
                <th className="px-5 py-3">Balance</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <SkeletonRows rows={6} cols={8} />
              ) : payments.length === 0 ? (
                <tr>
                  <td colSpan={8}>
                    <EmptyState
                      icon={<ReceiptIndianRupee className="h-6 w-6" />}
                      title="No payments recorded yet"
                      description="Record a full or partial payment against any member's membership."
                      action={
                        <Button
                          leftIcon={<Plus className="h-4 w-4" />}
                          onClick={() => setCreateOpen(true)}
                        >
                          Record First Payment
                        </Button>
                      }
                    />
                  </td>
                </tr>
              ) : (
                payments.map((p) => {
                  const canPayRemaining =
                    p.paymentStatus === 'PARTIAL' &&
                    (p.balance === null || p.balance >= 0.01) &&
                    Number.isSafeInteger(p.membershipId) &&
                    p.membershipId > 0
                  return (
                    <tr key={p.id} className="transition hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-slate-900 tabular-nums">
                          {p.paymentReference}
                        </p>
                        {p.transactionReference && (
                          <p className="text-[11px] text-slate-500 tabular-nums">
                            UTR: {p.transactionReference}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <button
                          type="button"
                          onClick={() => void handleOpenMember(p.memberId)}
                          className="text-left font-semibold text-slate-900 transition hover:text-emerald-700 hover:underline"
                        >
                          {p.memberName}
                        </button>
                        <p className="text-xs text-slate-500 tabular-nums">{p.membershipCode}</p>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-600 tabular-nums">
                        {formatDate(p.paymentDate, dateFormat)}
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge tone="indigo">{formatPaymentMethod(p.paymentMethod)}</Badge>
                      </td>
                      <td className="px-5 py-3.5 font-bold text-emerald-700 tabular-nums">
                        {formatCurrency(p.amount, currency)}
                      </td>
                      <td className="px-5 py-3.5 text-xs font-semibold tabular-nums">
                        <span className={(p.balance ?? 0) > 0 ? 'text-amber-600' : 'text-slate-400'}>
                          {p.balance !== null ? formatCurrency(p.balance, currency) : '—'}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge status={p.paymentStatus} />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {canPayRemaining && (
                            <Button
                              size="sm"
                              variant="primary"
                              leftIcon={<Wallet className="h-3.5 w-3.5" />}
                              onClick={() => setPayMembershipId(p.membershipId)}
                            >
                              Pay Remaining
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="outline"
                            leftIcon={<FileText className="h-3.5 w-3.5" />}
                            onClick={() => setReceiptPayment(p)}
                          >
                            View
                          </Button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {pageData && (
          <Pagination
            page={pageData.number}
            totalPages={pageData.totalPages}
            totalElements={pageData.totalElements}
            size={pageData.size}
            onPageChange={setPage}
          />
        )}
      </Card>

      <PaymentCreateModal
        open={createOpen || payMembershipId !== null}
        preselectedMembershipId={payMembershipId}
        onClose={() => {
          setCreateOpen(false)
          setPayMembershipId(null)
        }}
        onSaved={(saved) => {
          void loadPayments()
          setReceiptPayment(saved)
        }}
      />

      <PaymentReceiptModal
        open={Boolean(receiptPayment)}
        payment={receiptPayment}
        onClose={() => setReceiptPayment(null)}
      />

      <MemberDetailModal
        open={Boolean(viewingMember)}
        member={viewingMember}
        onClose={() => setViewingMember(null)}
      />
    </div>
  )
}
