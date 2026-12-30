import React, { useEffect, useState } from 'react'
import {
  Mail,
  Phone,
  MapPin,
  Calendar,
  ShieldAlert,
  FileText,
  Pencil,
  CreditCard,
  Loader2,
  Layers,
} from 'lucide-react'
import { Modal } from '../ui/Modal'
import { ActiveBadge, Badge, StatusBadge } from '../ui/Badge'
import { Button } from '../ui/Button'
import { useAuth } from '../../context/AuthContext'
import { membershipApi } from '../../api/membershipApi'
import { paymentApi } from '../../api/paymentApi'
import { normalizeApiError } from '../../api/client'
import { formatCurrency, formatDate, formatDateTime, getInitials } from '../../utils/format'
import type {
  MemberResponse,
  MembershipPaymentSummaryResponse,
  MembershipResponse,
} from '../../types'

function derivePaymentStatus(
  summary: MembershipPaymentSummaryResponse,
): 'PAID' | 'PARTIAL' | 'UNPAID' {
  const balance = Number(summary.balance ?? 0)
  const paid = Number(summary.amountPaid ?? 0)
  if (balance < 0.01) return 'PAID'
  if (paid > 0) return 'PARTIAL'
  return 'UNPAID'
}

function sortMemberships(list: MembershipResponse[]): MembershipResponse[] {
  return [...list].sort((a, b) => {
    const aActive = a.membershipStatus === 'ACTIVE' ? 0 : 1
    const bActive = b.membershipStatus === 'ACTIVE' ? 0 : 1
    if (aActive !== bActive) return aActive - bActive
    return (b.id || 0) - (a.id || 0)
  })
}

export function MemberDetailModal({
  member,
  open,
  onClose,
  onEdit,
}: {
  member: MemberResponse | null
  open: boolean
  onClose: () => void
  onEdit?: (member: MemberResponse) => void
}) {
  const { currency, dateFormat } = useAuth()
  const [memberships, setMemberships] = useState<MembershipResponse[]>([])
  const [paymentSummaries, setPaymentSummaries] = useState<
    Record<number, MembershipPaymentSummaryResponse>
  >({})
  const [loadingMemberships, setLoadingMemberships] = useState(false)
  const [membershipError, setMembershipError] = useState('')

  useEffect(() => {
    if (!open || !member?.id) {
      setMemberships([])
      setPaymentSummaries({})
      setMembershipError('')
      return
    }

    let cancelled = false
    setLoadingMemberships(true)
    setMemberships([])
    setPaymentSummaries({})
    setMembershipError('')

    membershipApi
      .getByMemberId(member.id)
      .then(async (list) => {
        if (cancelled) return
        const sorted = sortMemberships(list)
        setMemberships(sorted)

        const validIds = sorted
          .map((m) => m.id)
          .filter((id) => Number.isSafeInteger(id) && id > 0)

        if (validIds.length > 0) {
          const results = await Promise.allSettled(
            validIds.map((id) => paymentApi.getMembershipSummary(id)),
          )
          if (cancelled) return
          const map: Record<number, MembershipPaymentSummaryResponse> = {}
          results.forEach((res, idx) => {
            if (res.status === 'fulfilled') {
              map[validIds[idx]] = res.value
            }
          })
          setPaymentSummaries(map)
        }
      })
      .catch((err) => {
        if (cancelled) return
        const norm = normalizeApiError(err)
        if (norm.status === 404) {
          setMemberships([])
        } else {
          setMembershipError(norm.message || 'Could not load membership details.')
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingMemberships(false)
      })

    return () => {
      cancelled = true
    }
  }, [open, member?.id])

  if (!member) return null

  const fullName = `${member.firstName} ${member.lastName}`.trim()

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Member Profile"
      subtitle={member.memberCode}
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
          {onEdit && (
            <Button
              leftIcon={<Pencil className="h-4 w-4" />}
              onClick={() => {
                onClose()
                onEdit(member)
              }}
            >
              Edit Member
            </Button>
          )}
        </>
      }
    >
      <div className="space-y-5">
        <div className="flex items-center gap-4 rounded-xl border border-slate-100 bg-slate-50/70 p-4">
          {member.profilePhoto ? (
            <img
              src={member.profilePhoto}
              alt={fullName}
              className="h-14 w-14 rounded-2xl object-cover ring-2 ring-white"
            />
          ) : (
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-700 text-lg font-bold text-white">
              {getInitials(fullName)}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-bold text-slate-900">{fullName}</h3>
              <ActiveBadge active={member.active} />
            </div>
            <p className="mt-0.5 text-xs font-medium text-slate-500 tabular-nums">
              {member.memberCode}
              {member.gender ? ` • ${member.gender}` : ''}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <DetailRow icon={<Phone className="h-4 w-4" />} label="Mobile" value={member.mobile || '—'} />
          <DetailRow icon={<Mail className="h-4 w-4" />} label="Email" value={member.email || '—'} />
          <DetailRow
            icon={<Calendar className="h-4 w-4" />}
            label="Joining Date"
            value={formatDate(member.joiningDate, dateFormat)}
          />
          <DetailRow
            icon={<Calendar className="h-4 w-4" />}
            label="Date of Birth"
            value={formatDate(member.dateOfBirth, dateFormat)}
          />
          <DetailRow
            icon={<MapPin className="h-4 w-4" />}
            label="Address"
            value={[member.address, member.city].filter(Boolean).join(', ') || '—'}
          />
          <DetailRow
            icon={<ShieldAlert className="h-4 w-4" />}
            label="Emergency Contact"
            value={
              [member.emergencyContactName, member.emergencyContactNumber]
                .filter(Boolean)
                .join(' • ') || '—'
            }
          />
        </div>

        {member.remarks && (
          <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
              <FileText className="h-3.5 w-3.5" />
              Remarks
            </div>
            <p className="mt-1.5 text-sm text-slate-700">{member.remarks}</p>
          </div>
        )}

        {/* Membership History Section */}
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-slate-500 uppercase">
              <CreditCard className="h-3.5 w-3.5 text-emerald-600" />
              <span>Memberships</span>
            </div>
            {!loadingMemberships && (
              <Badge tone="indigo">
                <Layers className="h-3 w-3" />
                Total Memberships: {memberships.length}
              </Badge>
            )}
          </div>

          {loadingMemberships ? (
            <div className="mt-3 flex items-center gap-2 text-xs text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
              <span>Loading memberships...</span>
            </div>
          ) : membershipError ? (
            <p className="mt-2.5 text-xs text-rose-600">{membershipError}</p>
          ) : memberships.length === 0 ? (
            <p className="mt-2.5 text-xs text-slate-500">
              No memberships assigned to this member yet.
            </p>
          ) : (
            <div className="mt-3 space-y-3">
              {memberships.map((ms) => {
                const summary = paymentSummaries[ms.id]
                const paymentStatus = summary ? derivePaymentStatus(summary) : null
                const isActive = ms.membershipStatus === 'ACTIVE'
                return (
                  <div
                    key={Number.isFinite(ms.id) ? ms.id : ms.membershipCode}
                    className={`rounded-xl bg-white p-3.5 ring-1 transition ${
                      isActive ? 'ring-emerald-300 shadow-xs' : 'ring-slate-200/80'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-slate-900">{ms.planName}</p>
                        <p className="text-[11px] font-medium text-slate-500 tabular-nums">
                          {ms.membershipCode}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <StatusBadge status={ms.membershipStatus} />
                        {paymentStatus && <StatusBadge status={paymentStatus} />}
                      </div>
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                      <div className="rounded-lg bg-slate-50/80 p-2">
                        <p className="text-[10px] font-medium text-slate-400 uppercase">Validity</p>
                        <p className="mt-0.5 font-semibold text-slate-800 tabular-nums">
                          {formatDate(ms.startDate, dateFormat)} →{' '}
                          {formatDate(ms.endDate, dateFormat)}
                        </p>
                      </div>
                      <div className="rounded-lg bg-slate-50/80 p-2">
                        <p className="text-[10px] font-medium text-slate-400 uppercase">Fee</p>
                        <p className="mt-0.5 font-semibold text-slate-900 tabular-nums">
                          {formatCurrency(ms.amount, currency)}
                        </p>
                      </div>
                      <div className="rounded-lg bg-slate-50/80 p-2">
                        <p className="text-[10px] font-medium text-slate-400 uppercase">Paid</p>
                        <p className="mt-0.5 font-semibold text-emerald-700 tabular-nums">
                          {summary ? formatCurrency(summary.amountPaid, currency) : '—'}
                        </p>
                      </div>
                      <div className="rounded-lg bg-slate-50/80 p-2">
                        <p className="text-[10px] font-medium text-slate-400 uppercase">Balance</p>
                        <p
                          className={`mt-0.5 font-semibold tabular-nums ${
                            summary && summary.balance > 0 ? 'text-amber-600' : 'text-slate-600'
                          }`}
                        >
                          {summary ? formatCurrency(summary.balance, currency) : '—'}
                        </p>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        <div className="flex flex-wrap justify-between gap-2 border-t border-slate-100 pt-3 text-[11px] text-slate-400 tabular-nums">
          <span>Created: {formatDateTime(member.createdAt, dateFormat)}</span>
          <span>Updated: {formatDateTime(member.updatedAt, dateFormat)}</span>
        </div>
      </div>
    </Modal>
  )
}

function DetailRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode
  label: string
  value: string
}) {
  return (
    <div className="rounded-xl border border-slate-100 bg-white p-3">
      <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
        {icon}
        <span>{label}</span>
      </div>
      <p className="mt-1 break-words text-sm font-medium text-slate-800">{value}</p>
    </div>
  )
}
