import React, { useEffect, useState } from 'react'
import { Wallet, Loader2, CheckCircle2 } from 'lucide-react'
import { Modal } from '../ui/Modal'
import { Input } from '../ui/Input'
import { Select } from '../ui/Select'
import { Textarea } from '../ui/Textarea'
import { Button } from '../ui/Button'
import { membershipApi } from '../../api/membershipApi'
import { paymentApi } from '../../api/paymentApi'
import { getErrorMessage, getValidationErrors } from '../../api/client'
import { useToast } from '../../context/ToastContext'
import { useAuth } from '../../context/AuthContext'
import { formatCurrency, todayISO } from '../../utils/format'
import type {
  MembershipPaymentSummaryResponse,
  MembershipResponse,
  PaymentMethod,
  PaymentResponse,
} from '../../types'

function parsePositiveId(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined || value === '') return null
  const str = String(value).trim()
  if (!/^\d+$/.test(str)) return null
  const num = Number(str)
  return Number.isSafeInteger(num) && num > 0 ? num : null
}

function getMembershipOptionId(m: MembershipResponse): number | null {
  const raw = m.id ?? (m as unknown as { membershipId?: number }).membershipId
  return parsePositiveId(raw)
}

export function PaymentCreateModal({
  open,
  preselectedMembershipId,
  onClose,
  onSaved,
}: {
  open: boolean
  preselectedMembershipId?: number | null
  onClose: () => void
  onSaved: (payment: PaymentResponse) => void
}) {
  const toast = useToast()
  const { currency } = useAuth()

  const [memberships, setMemberships] = useState<MembershipResponse[]>([])
  const [loadingMemberships, setLoadingMemberships] = useState(false)

  const [membershipId, setMembershipId] = useState('')
  const [summary, setSummary] = useState<MembershipPaymentSummaryResponse | null>(null)
  const [loadingSummary, setLoadingSummary] = useState(false)

  const [amount, setAmount] = useState('')
  const [paymentDate, setPaymentDate] = useState(todayISO())
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI')
  const [transactionReference, setTransactionReference] = useState('')
  const [remarks, setRemarks] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    setErrors({})
    setPaymentDate(todayISO())
    setPaymentMethod('UPI')
    setTransactionReference('')
    setRemarks('')
    setAmount('')
    setSummary(null)
    const validPreselectedId = parsePositiveId(preselectedMembershipId)
    setMembershipId(validPreselectedId !== null ? String(validPreselectedId) : '')

    setLoadingMemberships(true)
    membershipApi
      .search({ page: 0, size: 100, sort: 'id,desc' })
      .then((page) => setMemberships(page.content))
      .catch((err) => toast.error('Failed to load memberships', getErrorMessage(err)))
      .finally(() => setLoadingMemberships(false))
  }, [open, preselectedMembershipId, toast])

  useEffect(() => {
    const parsedId = parsePositiveId(membershipId)
    if (!open || parsedId === null) {
      setSummary(null)
      return
    }
    setLoadingSummary(true)
    paymentApi
      .getMembershipSummary(parsedId)
      .then((res) => {
        setSummary(res)
        if (res.balance > 0) {
          setAmount(String(res.balance))
        } else {
          setAmount('')
        }
      })
      .catch((err) => {
        setSummary(null)
        toast.error('Failed to load payment summary', getErrorMessage(err))
      })
      .finally(() => setLoadingSummary(false))
  }, [open, membershipId, toast])

  const fullyPaid = summary !== null && summary.balance < 0.01

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const nextErrors: Record<string, string> = {}
    const amtNum = Number(amount)
    const parsedMembershipId = parsePositiveId(membershipId)
    if (parsedMembershipId === null) nextErrors.membershipId = 'Please select a valid membership'
    if (!Number.isFinite(amtNum) || amtNum <= 0) {
      nextErrors.amount = 'Amount must be greater than 0'
    } else if (summary && amtNum > summary.balance) {
      nextErrors.amount = `Cannot exceed remaining balance of ${formatCurrency(summary.balance, currency)}`
    }
    if (!paymentDate) nextErrors.paymentDate = 'Payment date is required'
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    setSaving(true)
    try {
      const saved = await paymentApi.create({
        membershipId: parsedMembershipId!,
        amount: amtNum,
        paymentDate,
        paymentMethod,
        transactionReference: transactionReference.trim() || undefined,
        remarks: remarks.trim() || undefined,
      })
      toast.success(
        'Payment recorded',
        `${saved.paymentReference} — ${formatCurrency(saved.amount, currency)} (${saved.paymentStatus})`,
      )
      onSaved(saved)
      onClose()
    } catch (err) {
      const fieldErrors = getValidationErrors(err)
      if (Object.keys(fieldErrors).length > 0) setErrors(fieldErrors)
      toast.error('Payment failed', getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Record Payment"
      subtitle="Collect full or partial payment against a membership."
      size="md"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="payment-create-form"
            loading={saving}
            disabled={loadingMemberships || loadingSummary || fullyPaid || parsePositiveId(membershipId) === null}
            leftIcon={<Wallet className="h-4 w-4" />}
          >
            Record Payment
          </Button>
        </>
      }
    >
      <form id="payment-create-form" onSubmit={handleSubmit} className="space-y-4">
        <Select
          label="Membership"
          name="membershipId"
          required
          disabled={loadingMemberships || parsePositiveId(preselectedMembershipId) !== null}
          value={membershipId}
          onChange={(e) => setMembershipId(e.target.value)}
          error={errors.membershipId}
        >
          <option value="">
            {loadingMemberships ? 'Loading memberships...' : 'Select a membership'}
          </option>
          {memberships
            .map((m) => ({ m, optionId: getMembershipOptionId(m) }))
            .filter((entry): entry is { m: MembershipResponse; optionId: number } => entry.optionId !== null)
            .map(({ m, optionId }) => (
              <option key={optionId} value={optionId}>
                {m.membershipCode} — {m.memberName} ({m.planName})
              </option>
            ))}
        </Select>

        {loadingSummary && (
          <div className="flex items-center gap-2 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 text-xs text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
            <span>Checking membership balance...</span>
          </div>
        )}

        {summary && !loadingSummary && (
          <div
            className={`rounded-xl border p-4 ${
              fullyPaid
                ? 'border-emerald-200 bg-emerald-50/70'
                : 'border-slate-200 bg-slate-50/70'
            }`}
          >
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-slate-700">
                {summary.memberName} • {summary.planName}
              </span>
              {fullyPaid && (
                <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Fully Paid
                </span>
              )}
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2">
              <div className="rounded-lg bg-white p-2.5 ring-1 ring-slate-200/70">
                <p className="text-[10px] font-medium text-slate-500 uppercase">Total Due</p>
                <p className="mt-0.5 text-sm font-bold text-slate-900 tabular-nums">
                  {formatCurrency(summary.amountDue, currency)}
                </p>
              </div>
              <div className="rounded-lg bg-white p-2.5 ring-1 ring-slate-200/70">
                <p className="text-[10px] font-medium text-slate-500 uppercase">Paid</p>
                <p className="mt-0.5 text-sm font-bold text-emerald-700 tabular-nums">
                  {formatCurrency(summary.amountPaid, currency)}
                </p>
              </div>
              <div className="rounded-lg bg-white p-2.5 ring-1 ring-slate-200/70">
                <p className="text-[10px] font-medium text-slate-500 uppercase">Balance</p>
                <p
                  className={`mt-0.5 text-sm font-bold tabular-nums ${
                    summary.balance > 0 ? 'text-amber-600' : 'text-emerald-700'
                  }`}
                >
                  {formatCurrency(summary.balance, currency)}
                </p>
              </div>
            </div>
            {summary.balance > 0 && (
              <button
                type="button"
                onClick={() => setAmount(String(summary.balance))}
                className="mt-2.5 text-xs font-semibold text-emerald-700 hover:underline"
              >
                Fill full remaining balance ({formatCurrency(summary.balance, currency)})
              </button>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label={`Payment Amount (${currency})`}
            name="amount"
            type="number"
            min="0.01"
            step="0.01"
            required
            disabled={fullyPaid}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            error={errors.amount}
            placeholder="0.00"
          />
          <Input
            label="Payment Date"
            name="paymentDate"
            type="date"
            required
            disabled={fullyPaid}
            value={paymentDate}
            onChange={(e) => setPaymentDate(e.target.value)}
            error={errors.paymentDate}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Select
            label="Payment Method"
            name="paymentMethod"
            required
            disabled={fullyPaid}
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
            options={[
              { label: 'UPI', value: 'UPI' },
              { label: 'Cash', value: 'CASH' },
              { label: 'Card', value: 'CARD' },
              { label: 'Bank Transfer', value: 'BANK_TRANSFER' },
              { label: 'Other', value: 'OTHER' },
            ]}
          />
          <Input
            label="Transaction Ref / UTR"
            name="transactionReference"
            disabled={fullyPaid}
            value={transactionReference}
            onChange={(e) => setTransactionReference(e.target.value)}
            placeholder="Optional UPI / Card ref"
          />
        </div>

        <Textarea
          label="Remarks"
          name="remarks"
          rows={2}
          disabled={fullyPaid}
          value={remarks}
          onChange={(e) => setRemarks(e.target.value)}
          placeholder="Optional notes for this receipt"
        />
      </form>
    </Modal>
  )
}
