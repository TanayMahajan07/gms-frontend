import React, { useEffect, useState } from 'react'
import { Save, Lock, Shield } from 'lucide-react'
import { meApi } from '../api/meApi'
import { getErrorMessage, getValidationErrors } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { PageHeader } from '../components/ui/PageHeader'
import { Card, CardHeader } from '../components/ui/Card'
import { Input } from '../components/ui/Input'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { PageLoader } from '../components/ui/Spinner'
import { getInitials } from '../utils/format'

export function ProfilePage() {
  const { updateUserFromProfile } = useAuth()
  const toast = useToast()

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [meta, setMeta] = useState({ username: '', role: '', fullName: '' })
  const [errors, setErrors] = useState<Record<string, string>>({})

  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    mobile: '',
    currentPassword: '',
    newPassword: '',
  })

  useEffect(() => {
    setLoading(true)
    meApi
      .getProfile()
      .then((p) => {
        setMeta({ username: p.username, role: p.role, fullName: p.fullName })
        setForm({
          firstName: p.firstName || '',
          lastName: p.lastName || '',
          email: p.email || '',
          mobile: p.mobile || '',
          currentPassword: '',
          newPassword: '',
        })
      })
      .catch((err) => toast.error('Failed to load profile', getErrorMessage(err)))
      .finally(() => setLoading(false))
  }, [toast])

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

    if (form.newPassword && !form.currentPassword) {
      setErrors({ currentPassword: 'Enter your current password to set a new password.' })
      return
    }

    setSaving(true)
    try {
      const updated = await meApi.updateProfile({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim() || undefined,
        email: form.email.trim(),
        mobile: form.mobile.trim() || undefined,
        currentPassword: form.currentPassword || undefined,
        newPassword: form.newPassword || undefined,
      })
      updateUserFromProfile(updated)
      setMeta({ username: updated.username, role: updated.role, fullName: updated.fullName })
      setForm((prev) => ({ ...prev, currentPassword: '', newPassword: '' }))
      toast.success('Profile updated', 'Your account details have been saved.')
    } catch (err) {
      const fieldErrors = getValidationErrors(err)
      if (Object.keys(fieldErrors).length > 0) setErrors(fieldErrors)
      toast.error('Failed to update profile', getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <PageLoader label="Loading your profile..." />
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title="My Profile"
        subtitle="Update your personal information and account password."
      />

      <Card className="p-5">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-700 text-lg font-bold text-white shadow-sm">
            {getInitials(meta.fullName || meta.username)}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-bold text-slate-900">{meta.fullName || meta.username}</h2>
            <p className="text-xs text-slate-500">@{meta.username}</p>
          </div>
          <Badge tone="indigo">
            <Shield className="h-3 w-3" />
            {meta.role.replace('_', ' ')}
          </Badge>
        </div>
      </Card>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardHeader title="Personal Details" subtitle="Used across audit logs and your profile." />
          <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
            <Input
              label="First Name"
              name="firstName"
              required
              value={form.firstName}
              onChange={(e) => setField('firstName', e.target.value)}
              error={errors.firstName}
            />
            <Input
              label="Last Name"
              name="lastName"
              value={form.lastName}
              onChange={(e) => setField('lastName', e.target.value)}
              error={errors.lastName}
            />
            <Input
              label="Email Address"
              name="email"
              type="email"
              required
              value={form.email}
              onChange={(e) => setField('email', e.target.value)}
              error={errors.email}
            />
            <Input
              label="Mobile Number"
              name="mobile"
              value={form.mobile}
              onChange={(e) => setField('mobile', e.target.value)}
              error={errors.mobile}
            />
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Change Password"
            subtitle="Leave blank if you want to keep your current password."
          />
          <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
            <Input
              label="Current Password"
              name="currentPassword"
              type="password"
              value={form.currentPassword}
              onChange={(e) => setField('currentPassword', e.target.value)}
              error={errors.currentPassword}
              leftIcon={<Lock className="h-4 w-4" />}
              placeholder="Required when changing password"
            />
            <Input
              label="New Password"
              name="newPassword"
              type="password"
              value={form.newPassword}
              onChange={(e) => setField('newPassword', e.target.value)}
              error={errors.newPassword}
              leftIcon={<Lock className="h-4 w-4" />}
              hint="At least 8 characters with a letter and a number"
            />
          </div>
        </Card>

        <div className="flex justify-end">
          <Button type="submit" size="lg" loading={saving} leftIcon={<Save className="h-4 w-4" />}>
            Save Profile
          </Button>
        </div>
      </form>
    </div>
  )
}
