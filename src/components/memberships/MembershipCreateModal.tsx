import React, { useEffect, useMemo, useState } from 'react'
import { CalendarRange } from 'lucide-react'
import { Modal } from '../ui/Modal'
import { Input } from '../ui/Input'
import { Select } from '../ui/Select'
import { Button } from '../ui/Button'
import { memberApi } from '../../api/memberApi'
import { planApi } from '../../api/planApi'
import { membershipApi } from '../../api/membershipApi'
import { getErrorMessage, getValidationErrors } from '../../api/client'
import { useToast } from '../../context/ToastContext'
import { useAuth } from '../../context/AuthContext'
import {
  calculateEndDatePreview,
  formatCurrency,
  formatDate,
  formatDuration,
  todayISO,
} from '../../utils/format'
import type { MemberResponse, MembershipResponse, PlanResponse } from '../../types'

export function MembershipCreateModal({
  open,
  preselectedMemberId,
  onClose,
  onSaved,
}: {
  open: boolean
  preselectedMemberId?: number | null
  onClose: () => void
  onSaved: (saved: MembershipResponse) => void
}) {
  const toast = useToast()
  const { currency, dateFormat } = useAuth()

  const [members, setMembers] = useState<MemberResponse[]>([])
  const [plans, setPlans] = useState<PlanResponse[]>([])
  const [loadingOptions, setLoadingOptions] = useState(false)

  const [memberId, setMemberId] = useState('')
  const [planId, setPlanId] = useState('')
  const [startDate, setStartDate] = useState(todayISO())
  const [amount, setAmount] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    setErrors({})
    setStartDate(todayISO())
    setMemberId(preselectedMemberId ? String(preselectedMemberId) : '')
    setPlanId('')
    setAmount('')

    setLoadingOptions(true)
    Promise.all([
      memberApi.search({ active: true, page: 0, size: 100, sort: 'firstName,asc' }),
      planApi.listActive(),
    ])
      .then(([membersPage, activePlans]) => {
        setMembers(membersPage.content)
        setPlans(activePlans)
        if (activePlans.length > 0) {
          setPlanId(String(activePlans[0].id))
          setAmount(String(activePlans[0].price))
        }
      })
      .catch((err) => toast.error('Failed to load members or plans', getErrorMessage(err)))
      .finally(() => setLoadingOptions(false))
  }, [open, preselectedMemberId, toast])

  const selectedPlan = useMemo(
    () => plans.find((p) => String(p.id) === planId) ?? null,
    [plans, planId],
  )

  const endDatePreview = useMemo(() => {
    if (!selectedPlan || !startDate) return ''
    return calculateEndDatePreview(startDate, selectedPlan.duration, selectedPlan.durationUnit)
  }, [selectedPlan, startDate])

  const handlePlanChange = (nextPlanId: string) => {
    setPlanId(nextPlanId)
    const found = plans.find((p) => String(p.id) === nextPlanId)
    if (found) setAmount(String(found.price))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const nextErrors: Record<string, string> = {}
    if (!memberId) nextErrors.memberId = 'Please select a member'
    if (!planId) nextErrors.planId = 'Please select a plan'
    if (!startDate) nextErrors.startDate = 'Start date is required'
    if (amount && Number(amount) <= 0) nextErrors.amount = 'Amount must be greater than 0'
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    setSaving(true)
    try {
      const saved = await membershipApi.create({
        memberId: Number(memberId),
        planId: Number(planId),
        startDate,
        amount: amount ? Number(amount) : undefined,
      })
      toast.success(
        'Membership assigned',
        `${saved.membershipCode} for ${saved.memberName}`,
      )
      onSaved(saved)
      onClose()
    } catch (err) {
      const fieldErrors = getValidationErrors(err)
      if (Object.keys(fieldErrors).length > 0) setErrors(fieldErrors)
      toast.error('Could not create membership', getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Assign New Membership"
      subtitle="Enroll an active member into a membership plan."
      size="md"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="membership-create-form"
            loading={saving}
            disabled={loadingOptions || plans.length === 0 || members.length === 0}
          >
            Create Membership
          </Button>
        </>
      }
    >
      <form id="membership-create-form" onSubmit={handleSubmit} className="space-y-4">
        <Select
          label="Member"
          name="memberId"
          required
          disabled={loadingOptions}
          value={memberId}
          onChange={(e) => setMemberId(e.target.value)}
          error={errors.memberId}
        >
          <option value="">
            {loadingOptions ? 'Loading active members...' : 'Select an active member'}
          </option>
          {members.map((m) => (
            <option key={m.id} value={m.id}>
              {m.firstName} {m.lastName} ({m.memberCode})
            </option>
          ))}
        </Select>

        <Select
          label="Membership Plan"
          name="planId"
          required
          disabled={loadingOptions}
          value={planId}
          onChange={(e) => handlePlanChange(e.target.value)}
          error={errors.planId}
        >
          <option value="">
            {loadingOptions ? 'Loading active plans...' : 'Select a plan'}
          </option>
          {plans.map((p) => (
            <option key={p.id} value={p.id}>
              {p.planName} — {formatDuration(p.duration, p.durationUnit)} ({formatCurrency(p.price, currency)})
            </option>
          ))}
        </Select>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Start Date"
            name="startDate"
            type="date"
            required
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            error={errors.startDate}
          />
          <Input
            label={`Amount (${currency})`}
            name="amount"
            type="number"
            min="0.01"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            error={errors.amount}
            hint="Defaults to plan price; override for discount"
          />
        </div>

        {selectedPlan && endDatePreview && (
          <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-emerald-900">
            <CalendarRange className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
            <div className="text-xs leading-relaxed">
              <p className="font-semibold">Calculated Validity Preview</p>
              <p className="mt-0.5 tabular-nums text-emerald-800">
                {formatDate(startDate, dateFormat)} to {formatDate(endDatePreview, dateFormat)} (
                {formatDuration(selectedPlan.duration, selectedPlan.durationUnit)})
              </p>
            </div>
          </div>
        )}

        {!loadingOptions && plans.length === 0 && (
          <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
            No active plans found. Create an active plan under the Plans module first.
          </p>
        )}
      </form>
    </Modal>
  )
}
