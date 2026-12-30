import React, { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Dumbbell,
  KeyRound,
  Lock,
  Sparkles,
  UserPlus,
} from 'lucide-react'
import { Input } from '../components/ui/Input'
import { Button } from '../components/ui/Button'
import { PageLoader } from '../components/ui/Spinner'
import { authApi } from '../api/authApi'
import {
  clearSubscriptionToken,
  getStoredSubscriptionToken,
  storeSubscriptionToken,
  subscriptionApi,
} from '../api/subscriptionApi'
import { getErrorMessage, getValidationErrors } from '../api/client'
import { useToast } from '../context/ToastContext'
import type { SubscriptionTokenResponse } from '../types'

interface LocationState {
  subscription?: SubscriptionTokenResponse
}

function formatINR(amount: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount)
}

export function SignupPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const toast = useToast()

  const initialState = (location.state as LocationState | null)?.subscription ?? null
  const tokenFromUrl = searchParams.get('token')
  const effectiveToken = tokenFromUrl || getStoredSubscriptionToken() || ''

  const [verifying, setVerifying] = useState(Boolean(effectiveToken))
  const [verifiedSub, setVerifiedSub] = useState<SubscriptionTokenResponse | null>(initialState)
  const [tokenError, setTokenError] = useState('')

  const [form, setForm] = useState({
    // Gym details
    gymName: '',
    gymCode: '',
    gymPhone: '',
    gymEmail: '',
    city: '',
    state: '',
    address: '',
    // Owner / Admin account details
    firstName: '',
    lastName: '',
    username: '',
    email: '',
    mobile: '',
    password: '',
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [generalError, setGeneralError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!effectiveToken) {
      setVerifying(false)
      setVerifiedSub(null)
      setTokenError('A valid subscription is required before creating a gym account.')
      return
    }

    let active = true
    ;(async () => {
      setVerifying(true)
      setTokenError('')
      try {
        const res = await subscriptionApi.verifyToken(effectiveToken)
        if (!active) return
        storeSubscriptionToken(res.subscriptionToken)
        setVerifiedSub(res)
      } catch (err) {
        if (!active) return
        clearSubscriptionToken()
        setVerifiedSub(null)
        setTokenError(
          getErrorMessage(err, 'Your subscription token is invalid or expired. Please subscribe again.'),
        )
      } finally {
        if (active) setVerifying(false)
      }
    })()

    return () => {
      active = false
    }
  }, [effectiveToken])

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
    if (!verifiedSub) return
    setGeneralError('')

    const nextErrors: Record<string, string> = {}
    if (!form.gymName.trim()) {
      nextErrors['gym.gymName'] = 'Gym name is required'
    }
    if (!form.firstName.trim()) {
      nextErrors['admin.firstName'] = 'First name is required'
    }
    if (form.username.trim().length < 3) {
      nextErrors['admin.username'] = 'Username must be at least 3 characters'
    }
    if (!form.email.trim()) {
      nextErrors['admin.email'] = 'Email address is required'
    }
    if (form.password.length < 8) {
      nextErrors['admin.password'] = 'Password must be at least 8 characters'
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    setLoading(true)
    try {
      const res = await authApi.registerGym({
        subscriptionToken: verifiedSub.subscriptionToken,
        gym: {
          gymName: form.gymName.trim(),
          gymCode: form.gymCode.trim() || undefined,
          phone: form.gymPhone.trim() || undefined,
          email: form.gymEmail.trim() || undefined,
          city: form.city.trim() || undefined,
          state: form.state.trim() || undefined,
          address: form.address.trim() || undefined,
          currency: 'INR',
          dateFormat: 'dd-MM-yyyy',
        },
        admin: {
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim() || undefined,
          username: form.username.trim(),
          email: form.email.trim(),
          mobile: form.mobile.trim() || undefined,
          password: form.password,
        },
      })

      clearSubscriptionToken()
      toast.success(
        'Gym account created!',
        `${res.gymName} is active until ${res.endDate}. Sign in as ${res.username}.`,
      )
      navigate('/login', { replace: true })
    } catch (err) {
      const fieldErrors = getValidationErrors(err)
      if (Object.keys(fieldErrors).length > 0) setErrors(fieldErrors)
      setGeneralError(getErrorMessage(err, 'Could not create gym account.'))
    } finally {
      setLoading(false)
    }
  }

  // Loading / verifying token state
  if (verifying) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4">
        <PageLoader label="Verifying your subscription..." />
      </div>
    )
  }

  // Gate screen when no valid subscription token is present
  if (!verifiedSub) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-slate-200/80 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 ring-1 ring-amber-200">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-slate-900">Subscription Required</h1>
          <p className="mt-2 text-sm text-slate-500">
            {tokenError || 'Please choose a subscription plan before creating your new gym account.'}
          </p>

          <div className="mt-6 flex flex-col gap-3">
            <Button
              size="lg"
              className="w-full"
              onClick={() => navigate('/subscribe')}
              leftIcon={<Sparkles className="h-4 w-4" />}
            >
              View Subscription Plans
            </Button>
            <Link
              to="/login"
              className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-emerald-600"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to sign in
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-10">
      <div className="w-full max-w-2xl">
        <div className="mb-6 flex items-center justify-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-md shadow-emerald-600/20">
            <Dumbbell className="h-5 w-5" />
          </div>
          <div>
            <p className="text-lg font-bold tracking-tight text-slate-900">PulseGMS</p>
            <p className="text-[11px] font-medium text-emerald-600">Step 2 of 2 — Create Gym Account</p>
          </div>
        </div>

        {/* Active subscription banner */}
        <div
          className={`mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-5 py-3.5 ${
            verifiedSub.bypass
              ? 'border-amber-200 bg-amber-50 text-amber-900'
              : 'border-emerald-200 bg-emerald-50 text-emerald-900'
          }`}
        >
          <div className="flex items-center gap-3">
            {verifiedSub.bypass ? (
              <KeyRound className="h-5 w-5 text-amber-600" />
            ) : (
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            )}
            <div>
              <p className="text-xs font-bold">
                {verifiedSub.bypass
                  ? 'Secret Bypass Code Verified'
                  : `${verifiedSub.planName} Subscription Active`}
              </p>
              <p className="text-[11px] opacity-80">
                {verifiedSub.bypass
                  ? `Bypass access granted (${verifiedSub.planName} duration)`
                  : `Paid ${formatINR(verifiedSub.amountPaid)} via ${verifiedSub.paymentMethod} • ${verifiedSub.durationMonths} month${verifiedSub.durationMonths > 1 ? 's' : ''}`}
              </p>
            </div>
          </div>
          <span className="rounded-full bg-white/80 px-2.5 py-1 text-[11px] font-semibold">
            Ready to register
          </span>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-8 shadow-sm">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Create your gym account</h1>
          <p className="mt-1 text-sm text-slate-500">
            Fill in your gym details and owner login credentials. You will be registered as the gym{' '}
            <span className="font-semibold">ADMIN</span>.
          </p>

          {generalError && (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
              {generalError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-6">
            {/* Gym Details */}
            <div>
              <div className="mb-3 flex items-center gap-2 border-b border-slate-100 pb-2">
                <Building2 className="h-4 w-4 text-emerald-600" />
                <h2 className="text-sm font-bold text-slate-800">Gym Details</h2>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Gym Name"
                  name="gymName"
                  required
                  value={form.gymName}
                  onChange={(e) => setField('gymName', e.target.value)}
                  error={errors['gym.gymName']}
                  placeholder="Iron Pulse Fitness"
                />
                <Input
                  label="Gym Code (Optional)"
                  name="gymCode"
                  value={form.gymCode}
                  onChange={(e) => setField('gymCode', e.target.value)}
                  error={errors['gym.gymCode']}
                  placeholder="Auto-generated if blank"
                />
                <Input
                  label="Gym Phone"
                  name="gymPhone"
                  value={form.gymPhone}
                  onChange={(e) => setField('gymPhone', e.target.value)}
                  error={errors['gym.phone']}
                  placeholder="+91 9876543210"
                />
                <Input
                  label="Gym Email"
                  name="gymEmail"
                  type="email"
                  value={form.gymEmail}
                  onChange={(e) => setField('gymEmail', e.target.value)}
                  error={errors['gym.email']}
                  placeholder="contact@yourgym.com"
                />
                <Input
                  label="City"
                  name="city"
                  value={form.city}
                  onChange={(e) => setField('city', e.target.value)}
                  placeholder="Pune"
                />
                <Input
                  label="State"
                  name="state"
                  value={form.state}
                  onChange={(e) => setField('state', e.target.value)}
                  placeholder="Maharashtra"
                />
              </div>

              <div className="mt-4">
                <Input
                  label="Address"
                  name="address"
                  value={form.address}
                  onChange={(e) => setField('address', e.target.value)}
                  placeholder="Street, Landmark, Area"
                />
              </div>
            </div>

            {/* Owner Account Details */}
            <div>
              <div className="mb-3 flex items-center gap-2 border-b border-slate-100 pb-2">
                <UserPlus className="h-4 w-4 text-emerald-600" />
                <h2 className="text-sm font-bold text-slate-800">Owner (Admin) Account</h2>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="First Name"
                  name="firstName"
                  required
                  value={form.firstName}
                  onChange={(e) => setField('firstName', e.target.value)}
                  error={errors['admin.firstName']}
                  placeholder="Rahul"
                />
                <Input
                  label="Last Name"
                  name="lastName"
                  value={form.lastName}
                  onChange={(e) => setField('lastName', e.target.value)}
                  error={errors['admin.lastName']}
                  placeholder="Sharma"
                />
                <Input
                  label="Username"
                  name="username"
                  required
                  value={form.username}
                  onChange={(e) => setField('username', e.target.value)}
                  error={errors['admin.username']}
                  placeholder="rahul.owner"
                />
                <Input
                  label="Mobile"
                  name="mobile"
                  value={form.mobile}
                  onChange={(e) => setField('mobile', e.target.value)}
                  error={errors['admin.mobile']}
                  placeholder="+91 9876543210"
                />
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Email Address"
                  name="email"
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setField('email', e.target.value)}
                  error={errors['admin.email']}
                  placeholder="rahul@yourgym.com"
                />
                <Input
                  label="Password"
                  name="password"
                  type="password"
                  required
                  value={form.password}
                  onChange={(e) => setField('password', e.target.value)}
                  error={errors['admin.password']}
                  hint="Minimum 8 characters"
                  placeholder="Create a strong password"
                />
              </div>
            </div>

            <Button
              type="submit"
              size="lg"
              loading={loading}
              className="w-full"
              leftIcon={<UserPlus className="h-4 w-4" />}
            >
              Create Gym Account
            </Button>
          </form>

          <div className="mt-6 text-center">
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-emerald-600"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to sign in
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
