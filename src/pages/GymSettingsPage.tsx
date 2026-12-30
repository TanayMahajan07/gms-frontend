import React, { useEffect, useState } from 'react'
import { Save, Building2, Bell, Receipt } from 'lucide-react'
import { meApi } from '../api/meApi'
import { getErrorMessage, getValidationErrors } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { PageHeader } from '../components/ui/PageHeader'
import { Card, CardHeader } from '../components/ui/Card'
import { Input } from '../components/ui/Input'
import { Select } from '../components/ui/Select'
import { Textarea } from '../components/ui/Textarea'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { PageLoader } from '../components/ui/Spinner'

export function GymSettingsPage() {
  const { setGymDirect } = useAuth()
  const toast = useToast()

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [gymCode, setGymCode] = useState('')
  const [gymStatus, setGymStatus] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})

  const [form, setForm] = useState({
    gymName: '',
    address: '',
    city: '',
    state: '',
    phone: '',
    email: '',
    logo: '',
    currency: 'INR',
    dateFormat: 'dd-MM-yyyy',
    expiryAlertThresholds: '3,7,15,30',
    receiptPrefix: 'RCPT',
  })

  useEffect(() => {
    setLoading(true)
    meApi
      .getGym()
      .then((g) => {
        setGymCode(g.gymCode)
        setGymStatus(g.status)
        setForm({
          gymName: g.gymName || '',
          address: g.address || '',
          city: g.city || '',
          state: g.state || '',
          phone: g.phone || '',
          email: g.email || '',
          logo: g.logo || '',
          currency: g.currency || 'INR',
          dateFormat: g.dateFormat || 'dd-MM-yyyy',
          expiryAlertThresholds: g.expiryAlertThresholds || '3,7,15,30',
          receiptPrefix: g.receiptPrefix || 'RCPT',
        })
        setGymDirect(g)
      })
      .catch((err) => toast.error('Failed to load gym settings', getErrorMessage(err)))
      .finally(() => setLoading(false))
  }, [setGymDirect, toast])

  const setField = (key: keyof typeof form, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }))
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev }
        delete next[key]
        return next
      })
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrors({})
    setSaving(true)
    try {
      const updated = await meApi.updateGym({
        gymName: form.gymName.trim(),
        address: form.address.trim() || undefined,
        city: form.city.trim() || undefined,
        state: form.state.trim() || undefined,
        phone: form.phone.trim() || undefined,
        email: form.email.trim() || undefined,
        logo: form.logo.trim() || undefined,
        currency: form.currency,
        dateFormat: form.dateFormat,
        expiryAlertThresholds: form.expiryAlertThresholds.trim(),
        receiptPrefix: form.receiptPrefix.trim(),
      })
      setGymDirect(updated)
      toast.success('Gym settings saved', 'Preferences updated across the workspace.')
    } catch (err) {
      const fieldErrors = getValidationErrors(err)
      if (Object.keys(fieldErrors).length > 0) setErrors(fieldErrors)
      toast.error('Failed to save settings', getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <PageLoader label="Loading gym settings..." />
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Gym Settings"
        subtitle="Manage your gym branding, contact info, currency, alerts, and receipt prefix."
        actions={
          <div className="flex items-center gap-2">
            <Badge tone="slate">{gymCode}</Badge>
            <Badge tone="emerald" dot>
              {gymStatus || 'ACTIVE'}
            </Badge>
          </div>
        }
      />

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardHeader
            title="Gym Profile"
            subtitle="Displayed in the sidebar and on printable payment receipts."
          />
          <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
            <Input
              label="Gym Name"
              name="gymName"
              required
              value={form.gymName}
              onChange={(e) => setField('gymName', e.target.value)}
              error={errors.gymName}
              leftIcon={<Building2 className="h-4 w-4" />}
            />
            <Input
              label="Logo URL"
              name="logo"
              value={form.logo}
              onChange={(e) => setField('logo', e.target.value)}
              error={errors.logo}
              placeholder="https://example.com/logo.png"
              hint="Optional http(s) URL"
            />
            <Input
              label="Phone Number"
              name="phone"
              value={form.phone}
              onChange={(e) => setField('phone', e.target.value)}
              error={errors.phone}
              placeholder="+91 9876543210"
            />
            <Input
              label="Email Address"
              name="email"
              type="email"
              value={form.email}
              onChange={(e) => setField('email', e.target.value)}
              error={errors.email}
              placeholder="contact@yourgym.com"
            />
            <div className="sm:col-span-2">
              <Textarea
                label="Address"
                name="address"
                rows={2}
                value={form.address}
                onChange={(e) => setField('address', e.target.value)}
                error={errors.address}
                placeholder="Building, street, landmark"
              />
            </div>
            <Input
              label="City"
              name="city"
              value={form.city}
              onChange={(e) => setField('city', e.target.value)}
              error={errors.city}
            />
            <Input
              label="State"
              name="state"
              value={form.state}
              onChange={(e) => setField('state', e.target.value)}
              error={errors.state}
            />
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Regional, Alerts &amp; Receipt Preferences"
            subtitle="Customize formatting, expiry reminder windows, and payment receipt numbering."
          />
          <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
            <Select
              label="Currency"
              name="currency"
              required
              value={form.currency}
              onChange={(e) => setField('currency', e.target.value)}
              error={errors.currency}
              options={[
                { label: 'INR (₹) — Indian Rupee', value: 'INR' },
                { label: 'USD ($) — US Dollar', value: 'USD' },
                { label: 'EUR (€) — Euro', value: 'EUR' },
              ]}
            />
            <Select
              label="Date Format"
              name="dateFormat"
              required
              value={form.dateFormat}
              onChange={(e) => setField('dateFormat', e.target.value)}
              error={errors.dateFormat}
              options={[
                { label: 'dd-MM-yyyy (31-12-2026)', value: 'dd-MM-yyyy' },
                { label: 'MM-dd-yyyy (12-31-2026)', value: 'MM-dd-yyyy' },
                { label: 'yyyy-MM-dd (2026-12-31)', value: 'yyyy-MM-dd' },
              ]}
            />
            <Input
              label="Expiry Alert Thresholds (Days)"
              name="expiryAlertThresholds"
              required
              value={form.expiryAlertThresholds}
              onChange={(e) => setField('expiryAlertThresholds', e.target.value)}
              error={errors.expiryAlertThresholds}
              leftIcon={<Bell className="h-4 w-4" />}
              hint="Comma-separated days, e.g. 3,7,15,30"
            />
            <Input
              label="Receipt Prefix"
              name="receiptPrefix"
              required
              value={form.receiptPrefix}
              onChange={(e) => setField('receiptPrefix', e.target.value)}
              error={errors.receiptPrefix}
              leftIcon={<Receipt className="h-4 w-4" />}
              hint="Letters, digits, _ or - (e.g. RCPT)"
            />
          </div>
        </Card>

        <div className="flex justify-end">
          <Button type="submit" size="lg" loading={saving} leftIcon={<Save className="h-4 w-4" />}>
            Save Gym Settings
          </Button>
        </div>
      </form>
    </div>
  )
}
