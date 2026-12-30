import React, { useEffect, useState } from 'react'
import { Modal } from '../ui/Modal'
import { Input } from '../ui/Input'
import { Select } from '../ui/Select'
import { Textarea } from '../ui/Textarea'
import { Button } from '../ui/Button'
import { planApi } from '../../api/planApi'
import { getErrorMessage, getValidationErrors } from '../../api/client'
import { useToast } from '../../context/ToastContext'
import { useAuth } from '../../context/AuthContext'
import type { DurationUnit, PlanRequest, PlanResponse } from '../../types'

export function PlanFormModal({
  open,
  plan,
  onClose,
  onSaved,
}: {
  open: boolean
  plan: PlanResponse | null
  onClose: () => void
  onSaved: (saved: PlanResponse) => void
}) {
  const toast = useToast()
  const { currency } = useAuth()
  const isEdit = Boolean(plan)

  const [planName, setPlanName] = useState('')
  const [duration, setDuration] = useState('1')
  const [durationUnit, setDurationUnit] = useState<DurationUnit>('MONTH')
  const [price, setPrice] = useState('')
  const [description, setDescription] = useState('')
  const [active, setActive] = useState(true)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    setErrors({})
    if (plan) {
      setPlanName(plan.planName)
      setDuration(String(plan.duration))
      setDurationUnit(plan.durationUnit)
      setPrice(String(plan.price))
      setDescription(plan.description || '')
      setActive(plan.active ?? true)
    } else {
      setPlanName('')
      setDuration('1')
      setDurationUnit('MONTH')
      setPrice('')
      setDescription('')
      setActive(true)
    }
  }, [open, plan])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const nextErrors: Record<string, string> = {}
    const durationNum = Number(duration)
    const priceNum = Number(price)
    if (!planName.trim()) nextErrors.planName = 'Plan name is required'
    if (!Number.isInteger(durationNum) || durationNum < 1) {
      nextErrors.duration = 'Duration must be a whole number >= 1'
    }
    if (!Number.isFinite(priceNum) || priceNum <= 0) {
      nextErrors.price = 'Price must be greater than 0'
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    const payload: PlanRequest = {
      planName: planName.trim(),
      duration: durationNum,
      durationUnit,
      price: priceNum,
      description: description.trim() || undefined,
      active,
    }

    setSaving(true)
    try {
      const saved = plan
        ? await planApi.update(plan.id, payload)
        : await planApi.create(payload)
      toast.success(isEdit ? 'Plan updated' : 'Plan created', saved.planName)
      onSaved(saved)
      onClose()
    } catch (err) {
      const fieldErrors = getValidationErrors(err)
      if (Object.keys(fieldErrors).length > 0) setErrors(fieldErrors)
      toast.error(isEdit ? 'Failed to update plan' : 'Failed to create plan', getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? `Edit Plan — ${plan?.planName}` : 'Create Membership Plan'}
      subtitle="Define pricing, billing duration, and availability for members."
      size="md"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="plan-form" loading={saving}>
            {isEdit ? 'Save Changes' : 'Create Plan'}
          </Button>
        </>
      }
    >
      <form id="plan-form" onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Plan Name"
          name="planName"
          required
          value={planName}
          onChange={(e) => setPlanName(e.target.value)}
          error={errors.planName}
          placeholder="e.g., Quarterly Strength & Cardio"
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Duration"
            name="duration"
            type="number"
            min={1}
            step={1}
            required
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
            error={errors.duration}
          />
          <Select
            label="Duration Unit"
            name="durationUnit"
            required
            value={durationUnit}
            onChange={(e) => setDurationUnit(e.target.value as DurationUnit)}
            error={errors.durationUnit}
            options={[
              { label: 'Day(s)', value: 'DAY' },
              { label: 'Month(s)', value: 'MONTH' },
              { label: 'Year(s)', value: 'YEAR' },
            ]}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label={`Price (${currency})`}
            name="price"
            type="number"
            min="0.01"
            step="0.01"
            required
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            error={errors.price}
            placeholder="1500.00"
          />
          <Select
            label="Status"
            name="active"
            value={String(active)}
            onChange={(e) => setActive(e.target.value === 'true')}
            options={[
              { label: 'Active', value: 'true' },
              { label: 'Inactive', value: 'false' },
            ]}
          />
        </div>

        <Textarea
          label="Description"
          name="description"
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          error={errors.description}
          placeholder="What's included in this plan? (gym floor, cardio zone, trainer consult, etc.)"
        />
      </form>
    </Modal>
  )
}
