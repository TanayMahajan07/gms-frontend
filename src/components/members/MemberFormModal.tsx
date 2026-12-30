import React, { useEffect, useState } from 'react'
import { Modal } from '../ui/Modal'
import { Input } from '../ui/Input'
import { Select } from '../ui/Select'
import { Textarea } from '../ui/Textarea'
import { Button } from '../ui/Button'
import { memberApi } from '../../api/memberApi'
import { getErrorMessage, getValidationErrors } from '../../api/client'
import { useToast } from '../../context/ToastContext'
import { todayISO } from '../../utils/format'
import type { Gender, MemberRequest, MemberResponse } from '../../types'

interface MemberFormState {
  firstName: string
  lastName: string
  gender: Gender | ''
  dateOfBirth: string
  mobile: string
  email: string
  address: string
  city: string
  emergencyContactName: string
  emergencyContactNumber: string
  joiningDate: string
  profilePhoto: string
  active: boolean
  remarks: string
}

const initialState = (): MemberFormState => ({
  firstName: '',
  lastName: '',
  gender: '',
  dateOfBirth: '',
  mobile: '',
  email: '',
  address: '',
  city: '',
  emergencyContactName: '',
  emergencyContactNumber: '',
  joiningDate: todayISO(),
  profilePhoto: '',
  active: true,
  remarks: '',
})

export function MemberFormModal({
  open,
  member,
  onClose,
  onSaved,
}: {
  open: boolean
  member: MemberResponse | null
  onClose: () => void
  onSaved: (saved: MemberResponse) => void
}) {
  const toast = useToast()
  const isEdit = Boolean(member)
  const [form, setForm] = useState<MemberFormState>(initialState)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    setErrors({})
    if (member) {
      setForm({
        firstName: member.firstName || '',
        lastName: member.lastName || '',
        gender: member.gender || '',
        dateOfBirth: member.dateOfBirth || '',
        mobile: member.mobile || '',
        email: member.email || '',
        address: member.address || '',
        city: member.city || '',
        emergencyContactName: member.emergencyContactName || '',
        emergencyContactNumber: member.emergencyContactNumber || '',
        joiningDate: member.joiningDate || todayISO(),
        profilePhoto: member.profilePhoto || '',
        active: member.active ?? true,
        remarks: member.remarks || '',
      })
    } else {
      setForm(initialState())
    }
  }, [open, member])

  const setField = <K extends keyof MemberFormState>(key: K, value: MemberFormState[K]) => {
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
    const nextErrors: Record<string, string> = {}
    if (!form.firstName.trim()) nextErrors.firstName = 'First name is required'
    if (!form.lastName.trim()) nextErrors.lastName = 'Last name is required'
    if (!form.joiningDate) nextErrors.joiningDate = 'Joining date is required'
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    const payload: MemberRequest = {
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      gender: form.gender || undefined,
      dateOfBirth: form.dateOfBirth || undefined,
      mobile: form.mobile.trim() || undefined,
      email: form.email.trim() || undefined,
      address: form.address.trim() || undefined,
      city: form.city.trim() || undefined,
      emergencyContactName: form.emergencyContactName.trim() || undefined,
      emergencyContactNumber: form.emergencyContactNumber.trim() || undefined,
      joiningDate: form.joiningDate,
      profilePhoto: form.profilePhoto.trim() || undefined,
      active: form.active,
      remarks: form.remarks.trim() || undefined,
    }

    setSaving(true)
    try {
      const saved = member
        ? await memberApi.update(member.id, payload)
        : await memberApi.create(payload)
      toast.success(
        isEdit ? 'Member updated' : 'Member registered',
        `${saved.firstName} ${saved.lastName} (${saved.memberCode})`,
      )
      onSaved(saved)
      onClose()
    } catch (err) {
      const fieldErrors = getValidationErrors(err)
      if (Object.keys(fieldErrors).length > 0) {
        setErrors(fieldErrors)
      }
      toast.error(isEdit ? 'Failed to update member' : 'Failed to create member', getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? `Edit Member — ${member?.memberCode}` : 'Register New Member'}
      subtitle={
        isEdit
          ? 'Update member personal details and emergency contact information.'
          : 'A unique member code will be generated automatically.'
      }
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="member-form" loading={saving}>
            {isEdit ? 'Save Changes' : 'Register Member'}
          </Button>
        </>
      }
    >
      <form id="member-form" onSubmit={handleSubmit} className="space-y-5">
        <div>
          <p className="mb-3 text-xs font-semibold tracking-wider text-slate-400 uppercase">
            Personal Details
          </p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="First Name"
              name="firstName"
              required
              value={form.firstName}
              onChange={(e) => setField('firstName', e.target.value)}
              error={errors.firstName}
              placeholder="Aarav"
            />
            <Input
              label="Last Name"
              name="lastName"
              required
              value={form.lastName}
              onChange={(e) => setField('lastName', e.target.value)}
              error={errors.lastName}
              placeholder="Sharma"
            />
            <Select
              label="Gender"
              name="gender"
              value={form.gender}
              onChange={(e) => setField('gender', e.target.value as Gender | '')}
              error={errors.gender}
              options={[
                { label: 'Select gender', value: '' },
                { label: 'Male', value: 'MALE' },
                { label: 'Female', value: 'FEMALE' },
                { label: 'Other', value: 'OTHER' },
              ]}
            />
            <Input
              label="Date of Birth"
              name="dateOfBirth"
              type="date"
              max={todayISO()}
              value={form.dateOfBirth}
              onChange={(e) => setField('dateOfBirth', e.target.value)}
              error={errors.dateOfBirth}
            />
            <Input
              label="Mobile Number"
              name="mobile"
              value={form.mobile}
              onChange={(e) => setField('mobile', e.target.value)}
              error={errors.mobile}
              placeholder="+91 9876543210"
            />
            <Input
              label="Email Address"
              name="email"
              type="email"
              value={form.email}
              onChange={(e) => setField('email', e.target.value)}
              error={errors.email}
              placeholder="aarav@example.com"
            />
            <Input
              label="Joining Date"
              name="joiningDate"
              type="date"
              required
              value={form.joiningDate}
              onChange={(e) => setField('joiningDate', e.target.value)}
              error={errors.joiningDate}
            />
            <Select
              label="Member Status"
              name="active"
              value={String(form.active)}
              onChange={(e) => setField('active', e.target.value === 'true')}
              options={[
                { label: 'Active', value: 'true' },
                { label: 'Inactive', value: 'false' },
              ]}
            />
          </div>
        </div>

        <div className="border-t border-slate-100 pt-4">
          <p className="mb-3 text-xs font-semibold tracking-wider text-slate-400 uppercase">
            Address &amp; Emergency Contact
          </p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Address"
              name="address"
              value={form.address}
              onChange={(e) => setField('address', e.target.value)}
              error={errors.address}
              placeholder="Street, apartment, area"
            />
            <Input
              label="City"
              name="city"
              value={form.city}
              onChange={(e) => setField('city', e.target.value)}
              error={errors.city}
              placeholder="Mumbai"
            />
            <Input
              label="Emergency Contact Name"
              name="emergencyContactName"
              value={form.emergencyContactName}
              onChange={(e) => setField('emergencyContactName', e.target.value)}
              error={errors.emergencyContactName}
              placeholder="Parent / Spouse"
            />
            <Input
              label="Emergency Contact Number"
              name="emergencyContactNumber"
              value={form.emergencyContactNumber}
              onChange={(e) => setField('emergencyContactNumber', e.target.value)}
              error={errors.emergencyContactNumber}
              placeholder="+91 9876500000"
            />
          </div>
        </div>

        <div className="border-t border-slate-100 pt-4">
          <div className="grid grid-cols-1 gap-4">
            <Input
              label="Profile Photo URL"
              name="profilePhoto"
              value={form.profilePhoto}
              onChange={(e) => setField('profilePhoto', e.target.value)}
              error={errors.profilePhoto}
              placeholder="https://..."
            />
            <Textarea
              label="Remarks"
              name="remarks"
              rows={2}
              value={form.remarks}
              onChange={(e) => setField('remarks', e.target.value)}
              error={errors.remarks}
              placeholder="Optional medical notes, goals, or referral info"
            />
          </div>
        </div>
      </form>
    </Modal>
  )
}
