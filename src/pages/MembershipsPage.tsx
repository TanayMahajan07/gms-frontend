import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Plus, CreditCard, RefreshCw, Wallet } from 'lucide-react'
import { membershipApi } from '../api/membershipApi'
import { memberApi } from '../api/memberApi'
import { paymentApi } from '../api/paymentApi'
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
import { MembershipCreateModal } from '../components/memberships/MembershipCreateModal'
import {
  MembershipRenewModal,
  type RenewableMembershipInfo,
} from '../components/memberships/MembershipRenewModal'
import { PaymentCreateModal } from '../components/payments/PaymentCreateModal'
import { formatCurrency, formatDate } from '../utils/format'
import type {
  MemberResponse,
  MembershipPaymentSummaryResponse,
  MembershipResponse,
  PageResponse,
} from '../types'

type DerivedPaymentStatus = 'PAID' | 'PARTIAL' | 'UNPAID'

function derivePaymentStatus(summary: MembershipPaymentSummaryResponse): DerivedPaymentStatus {
  const balance = Number(summary.balance ?? 0)
  const paid = Number(summary.amountPaid ?? 0)
  if (balance < 0.01) return 'PAID'
  if (paid > 0) return 'PARTIAL'
  return 'UNPAID'
}

const PAGE_SIZE = 10

export function MembershipsPage() {
  const { currency, dateFormat } = useAuth()
  const toast = useToast()
  const [searchParams, setSearchParams] = useSearchParams()

  const [pageData, setPageData] = useState<PageResponse<MembershipResponse> | null>(null)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState(() => searchParams.get('status') || '')
  const [page, setPage] = useState(0)

  const [createOpen, setCreateOpen] = useState(false)
  const [renewTarget, setRenewTarget] = useState<RenewableMembershipInfo | null>(null)
  const [paymentMembershipId, setPaymentMembershipId] = useState<number | null>(null)
  const [viewingMember, setViewingMember] = useState<MemberResponse | null>(null)
  const [paymentSummaries, setPaymentSummaries] = useState<
    Record<number, MembershipPaymentSummaryResponse>
  >({})
  const [loadingSummaries, setLoadingSummaries] = useState(false)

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

  const loadPaymentSummaries = useCallback(async (items: MembershipResponse[]) => {
    const validIds = items
      .map((m) => m.id)
      .filter((id) => Number.isSafeInteger(id) && id > 0)

    if (validIds.length === 0) {
      setPaymentSummaries({})
      return
    }

    setLoadingSummaries(true)
    const results = await Promise.allSettled(
      validIds.map((id) => paymentApi.getMembershipSummary(id)),
    )

    const nextMap: Record<number, MembershipPaymentSummaryResponse> = {}
    results.forEach((result, idx) => {
      if (result.status === 'fulfilled') {
        nextMap[validIds[idx]] = result.value
      }
    })
    setPaymentSummaries(nextMap)
    setLoadingSummaries(false)
  }, [])

  const loadMemberships = useCallback(async () => {
    setLoading(true)
    try {
      const res = await membershipApi.search({
        search: debouncedSearch || undefined,
        status: statusFilter || undefined,
        page,
        size: PAGE_SIZE,
        sort: 'id,desc',
      })
      setPageData(res)
      void loadPaymentSummaries(res.content ?? [])
    } catch (err) {
      toast.error('Failed to load memberships', getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [debouncedSearch, statusFilter, page, toast, loadPaymentSummaries])

  useEffect(() => {
    void loadMemberships()
  }, [loadMemberships])

  const memberships = pageData?.content ?? []

  return (
    <div className="space-y-6">
      <PageHeader
        title="Memberships"
        subtitle="Track active enrollments, renew expiring plans, and collect dues."
        actions={
          <Button
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={() => setCreateOpen(true)}
          >
            New Membership
          </Button>
        }
      />

      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search by code, member name, or plan..."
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
                { label: 'Active', value: 'ACTIVE' },
                { label: 'Expired', value: 'EXPIRED' },
                { label: 'Suspended', value: 'SUSPENDED' },
                { label: 'Cancelled', value: 'CANCELLED' },
              ]}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50/70 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
              <tr>
                <th className="px-5 py-3">Membership</th>
                <th className="px-5 py-3">Member</th>
                <th className="px-5 py-3">Plan</th>
                <th className="px-5 py-3">Total Plans</th>
                <th className="px-5 py-3">Validity Period</th>
                <th className="px-5 py-3">Fee</th>
                <th className="px-5 py-3">Payment</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <SkeletonRows rows={6} cols={9} />
              ) : memberships.length === 0 ? (
                <tr>
                  <td colSpan={9}>
                    <EmptyState
                      icon={<CreditCard className="h-6 w-6" />}
                      title="No memberships found"
                      description="Assign a membership plan to an active member to get started."
                      action={
                        <Button
                          leftIcon={<Plus className="h-4 w-4" />}
                          onClick={() => setCreateOpen(true)}
                        >
                          Assign Membership
                        </Button>
                      }
                    />
                  </td>
                </tr>
              ) : (
                memberships.map((ms) => {
                  const canRenew =
                    ms.membershipStatus === 'ACTIVE' || ms.membershipStatus === 'EXPIRED'
                  const summary = paymentSummaries[ms.id]
                  const paymentStatus = summary ? derivePaymentStatus(summary) : null
                  const canPay = paymentStatus === 'UNPAID' || paymentStatus === 'PARTIAL'
                  return (
                    <tr key={Number.isFinite(ms.id) ? ms.id : ms.membershipCode} className="transition hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-slate-900 tabular-nums">
                          {ms.membershipCode}
                        </p>
                      </td>
                      <td className="px-5 py-3.5">
                        <button
                          type="button"
                          onClick={() => void handleOpenMember(ms.memberId)}
                          className="text-left font-semibold text-slate-900 transition hover:text-emerald-700 hover:underline"
                        >
                          {ms.memberName}
                        </button>
                        <p className="text-xs text-slate-500 tabular-nums">{ms.memberCode}</p>
                      </td>
                      <td className="px-5 py-3.5 font-medium text-slate-700">{ms.planName}</td>
                      <td className="px-5 py-3.5">
                        {ms.totalMemberships !== undefined ? (
                          <Badge tone="indigo">
                            <span className="tabular-nums">{ms.totalMemberships}</span>
                          </Badge>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-600 tabular-nums">
                        {formatDate(ms.startDate, dateFormat)} → {formatDate(ms.endDate, dateFormat)}
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-slate-900 tabular-nums">
                        {formatCurrency(ms.amount, currency)}
                      </td>
                      <td className="px-5 py-3.5">
                        {summary && paymentStatus ? (
                          <div className="space-y-1">
                            <StatusBadge status={paymentStatus} />
                            {paymentStatus === 'PARTIAL' && (
                              <p className="text-[11px] font-medium text-amber-600 tabular-nums">
                                Due: {formatCurrency(summary.balance, currency)}
                              </p>
                            )}
                          </div>
                        ) : loadingSummaries ? (
                          <div className="h-5 w-16 animate-pulse rounded-full bg-slate-100" />
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge status={ms.membershipStatus} />
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1.5">
                          {canPay && (
                            <Button
                              size="sm"
                              variant="outline"
                              leftIcon={<Wallet className="h-3.5 w-3.5" />}
                              onClick={() => {
                                if (!Number.isSafeInteger(ms.id) || ms.id <= 0) {
                                  toast.error(
                                    'Membership ID missing',
                                    `Backend response for ${ms.membershipCode} did not include "id" or "membershipId". Check console / Network tab.`,
                                  )
                                  return
                                }
                                setPaymentMembershipId(ms.id)
                              }}
                            >
                              {paymentStatus === 'PARTIAL' ? 'Pay Balance' : 'Pay'}
                            </Button>
                          )}
                          {canRenew && (
                            <Button
                              size="sm"
                              variant="ghost"
                              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                              onClick={() => {
                                if (!Number.isSafeInteger(ms.id) || ms.id <= 0) {
                                  toast.error(
                                    'Membership ID missing',
                                    `Backend response for ${ms.membershipCode} did not include "id" or "membershipId". Check console / Network tab.`,
                                  )
                                  return
                                }
                                setRenewTarget({
                                  membershipId: ms.id,
                                  membershipCode: ms.membershipCode,
                                  memberName: ms.memberName,
                                  planName: ms.planName,
                                  endDate: ms.endDate,
                                })
                              }}
                            >
                              Renew
                            </Button>
                          )}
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

      <MembershipCreateModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSaved={() => void loadMemberships()}
      />

      <MembershipRenewModal
        open={Boolean(renewTarget)}
        source={renewTarget}
        onClose={() => setRenewTarget(null)}
        onRenewed={() => void loadMemberships()}
      />

      <PaymentCreateModal
        open={paymentMembershipId !== null}
        preselectedMembershipId={paymentMembershipId}
        onClose={() => setPaymentMembershipId(null)}
        onSaved={() => void loadMemberships()}
      />

      <MemberDetailModal
        open={Boolean(viewingMember)}
        member={viewingMember}
        onClose={() => setViewingMember(null)}
      />
    </div>
  )
}
