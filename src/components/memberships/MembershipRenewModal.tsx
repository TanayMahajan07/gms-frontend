import React, { useEffect, useMemo, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { Modal } from '../ui/Modal'
import { Input } from '../ui/Input'
import { Select } from '../ui/Select'
import { Button } from '../ui/Button'
import { planApi } from '../../api/planApi'
import { membershipApi } from '../../api/membershipApi'
import { getErrorMessage } from '../../api/client'
import { useToast } from '../../context/ToastContext'
import { useAuth } from '../../context/AuthContext'
import {
  calculateEndDatePreview,
  formatCurrency,
  formatDate,
  formatDuration,
  todayISO,
} from '../../utils/format'
import type { MembershipResponse, PlanResponse } from '../../types'

export interface RenewableMembershipInfo {
  membershipId: number
  membershipCode: string
  memberName: string
  planName: string
  endDate: string
}

function resolveRenewStart(sourceEndDate: string): string {
  const today = todayISO()
  if (sourceEndDate && sourceEndDate >= today) {
    const [y, m, d] = sourceEndDate.split('-').map(Number)
    const dt = new Date(y, m - 1, d + 1)
    const yy = dt.getFullYear()
    const mm = String(dt.getMonth() + 1).padStart(2, '0')
    const dd = String(dt.getDate()).padStart(2, '0')
    return `${yy}-${mm}-${dd}`
  }
  return today
}

export function MembershipRenewModal({
  open,
  source,
  onClose,
  onRenewed,
}: {
  open: boolean
  source: RenewableMembershipInfo | null
  onClose: () => void
  onRenewed: (saved: MembershipResponse) => void
}) {
  const toast = useToast()
  const { currency, dateFormat } = useAuth()

  const [plans, setPlans] = useState<PlanResponse[]>([])
  const [loading, setLoading] = useState(false)
  const [planId, setPlanId] = useState('')
  const [amount, setAmount] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open || !source) return
    setLoading(true)
    planApi
      .listActive()
      .then((list) => {
        setPlans(list)
        if (list.length > 0) {
          const matching = list.find((p) => p.planName === source.planName) ?? list[0]
          setPlanId(String(matching.id))
          setAmount(String(matching.price))
        }
      })
      .catch((err) => toast.error('Failed to load active plans', getErrorMessage(err)))
      .finally(() => setLoading(false))
  }, [open, source, toast])

  const selectedPlan = useMemo(
    () => plans.find((p) => String(p.id) === planId) ?? null,
    [plans, planId],
  )

  const newStartDate = source ? resolveRenewStart(source.endDate) : todayISO()
  const newEndDate = selectedPlan
    ? calculateEndDatePreview(newStartDate, selectedPlan.duration, selectedPlan.durationUnit)
    : ''

  const handlePlanChange = (nextPlanId: string) => {
    setPlanId(nextPlanId)
    const found = plans.find((p) => String(p.id) === nextPlanId)
    if (found) setAmount(String(found.price))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!source || !planId) return
    if (!Number.isSafeInteger(source.membershipId) || source.membershipId <= 0) {
      toast.error('Invalid membership ID', 'Unable to renew because membership ID is missing.')
      return
    }

    setSaving(true)
    try {
      const saved = await membershipApi.renew(source.membershipId, {
        planId: Number(planId),
        amount: amount ? Number(amount) : undefined,
      })
      toast.success(
        'Membership renewed',
        `${saved.memberName} is now active until ${formatDate(saved.endDate, dateFormat)}`,
      )
      onRenewed(saved)
      onClose()
    } catch (err) {
      toast.error('Renewal failed', getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  if (!source) return null

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Renew Membership"
      subtitle={`${source.memberName} • ${source.membershipCode}`}
      size="md"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="membership-renew-form"
            loading={saving}
            disabled={loading || !planId}
            leftIcon={<RefreshCw className="h-4 w-4" />}
          >
            Confirm Renewal
          </Button>
        </>
      }
    >
      <form id="membership-renew-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs">
          <div className="flex justify-between gap-2">
            <span className="text-slate-500">Current Plan</span>
            <span className="font-semibold text-slate-800">{source.planName}</span>
          </div>
          <div className="mt-1.5 flex justify-between gap-2">
            <span className="text-slate-500">Current End Date</span>
            <span className="font-semibold tabular-nums text-slate-800">
              {formatDate(source.endDate, dateFormat)}
            </span>
          </div>
        </div>

        <Select
          label="Renewal Plan"
          name="planId"
          required
          disabled={loading}
          value={planId}
          onChange={(e) => handlePlanChange(e.target.value)}
        >
          <option value="">{loading ? 'Loading plans...' : 'Select a plan'}</option>
          {plans.map((p) => (
            <option key={p.id} value={p.id}>
              {p.planName} — {formatDuration(p.duration, p.durationUnit)} (
              {formatCurrency(p.price, currency)})
            </option>
          ))}
        </Select>

        <Input
          label={`Renewal Amount (${currency})`}
          name="amount"
          type="number"
          min="0.01"
          step="0.01"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          hint="Defaults to plan price; you can adjust if offering a renewal discount."
        />

        {selectedPlan && newEndDate && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs text-emerald-900">
            <p className="font-semibold">New Membership Period</p>
            <p className="mt-1 tabular-nums text-emerald-800">
              {formatDate(newStartDate, dateFormat)} → {formatDate(newEndDate, dateFormat)}
            </p>
            <p className="mt-1 text-[11px] text-emerald-700/90">
              The previous active membership (if still active) will be marked as expired automatically.
            </p>
          </div>
        )}
      </form>
    </Modal>
  )
}
