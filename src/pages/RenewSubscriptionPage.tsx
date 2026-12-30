import React, { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CreditCard,
  Dumbbell,
  KeyRound,
  LogOut,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Modal } from '../components/ui/Modal'
import { PageLoader } from '../components/ui/Spinner'
import { Badge } from '../components/ui/Badge'
import { subscriptionApi } from '../api/subscriptionApi'
import { getErrorMessage } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import type { SubscriptionPlanResponse } from '../types'

const PAYMENT_METHODS = [
  { value: 'UPI', label: 'UPI (GPay / PhonePe / Paytm)' },
  { value: 'CARD', label: 'Credit / Debit Card' },
  { value: 'BANK_TRANSFER', label: 'Net Banking / Bank Transfer' },
]

function formatINR(amount: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount)
}

export function RenewSubscriptionPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const { gym, subscriptionStatus, refreshSubscription, logout, isSubscriptionExpired } = useAuth()

  const [plans, setPlans] = useState<SubscriptionPlanResponse[]>([])
  const [loadingPlans, setLoadingPlans] = useState(true)
  const [plansError, setPlansError] = useState('')

  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlanResponse | null>(null)
  const [checkoutOpen, setCheckoutOpen] = useState(false)
  const [paymentMethod, setPaymentMethod] = useState('UPI')
  const [transactionRef, setTransactionRef] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const [bypassCode, setBypassCode] = useState('')
  const [bypassError, setBypassError] = useState('')
  const [submittingBypass, setSubmittingBypass] = useState(false)

  useEffect(() => {
    let active = true
    ;(async () => {
      setLoadingPlans(true)
      setPlansError('')
      try {
        const [data] = await Promise.all([subscriptionApi.getPlans(), refreshSubscription()])
        if (!active) return
        setPlans(data)
        const popular = data.find((p) => p.popular) ?? data[0] ?? null
        setSelectedPlan(popular)
      } catch (err) {
        if (!active) return
        setPlansError(getErrorMessage(err, 'Could not load subscription plans.'))
      } finally {
        if (active) setLoadingPlans(false)
      }
    })()
    return () => {
      active = false
    }
  }, [refreshSubscription])

  const openCheckout = (plan: SubscriptionPlanResponse) => {
    setSelectedPlan(plan)
    setTransactionRef('')
    setCheckoutOpen(true)
  }

  const handleRenewPaid = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedPlan) return
    setSubmitting(true)
    try {
      const status = await subscriptionApi.renew({
        planCode: selectedPlan.planCode,
        paymentMethod,
        transactionReference: transactionRef.trim() || undefined,
      })
      await refreshSubscription()
      setCheckoutOpen(false)
      toast.success(
        'Subscription renewed!',
        `${status.planName} is active until ${status.endDate}.`,
      )
      navigate('/dashboard', { replace: true })
    } catch (err) {
      toast.error('Renewal failed', getErrorMessage(err, 'Please try again.'))
    } finally {
      setSubmitting(false)
    }
  }

  const handleBypassRenew = async (e: React.FormEvent) => {
    e.preventDefault()
    setBypassError('')
    if (!bypassCode.trim()) {
      setBypassError('Please enter a secret code.')
      return
    }
    setSubmittingBypass(true)
    try {
      const status = await subscriptionApi.renew({
        planCode: selectedPlan?.planCode || 'PLAN_1Y',
        bypassCode: bypassCode.trim(),
      })
      await refreshSubscription()
      toast.success(
        'Subscription renewed via bypass code!',
        `Active until ${status.endDate}.`,
      )
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setBypassError(getErrorMessage(err, 'Invalid secret code.'))
    } finally {
      setSubmittingBypass(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-md shadow-emerald-600/20">
              <Dumbbell className="h-5 w-5" />
            </div>
            <div>
              <p className="text-lg font-bold tracking-tight text-slate-900">PulseGMS</p>
              <p className="text-[11px] font-medium text-emerald-600">
                {gym?.gymName || 'Gym Subscription Renewal'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!isSubscriptionExpired && (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:text-emerald-700"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Dashboard
              </Link>
            )}
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<LogOut className="h-3.5 w-3.5" />}
              onClick={() => {
                logout()
                navigate('/login', { replace: true })
              }}
            >
              Sign out
            </Button>
          </div>
        </div>

        {/* Status Banner */}
        {subscriptionStatus && subscriptionStatus.status !== 'NONE' && (
          <div
            className={`mt-8 rounded-2xl border p-5 ${
              subscriptionStatus.status === 'EXPIRED'
                ? 'border-rose-200 bg-rose-50 text-rose-900'
                : subscriptionStatus.status === 'GRACE_PERIOD'
                  ? 'border-amber-300 bg-amber-50 text-amber-900'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-900'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                {subscriptionStatus.status === 'EXPIRED' ? (
                  <ShieldAlert className="mt-0.5 h-5 w-5 text-rose-600" />
                ) : (
                  <AlertTriangle className="mt-0.5 h-5 w-5 text-amber-600" />
                )}
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-bold">
                      {subscriptionStatus.status === 'EXPIRED'
                        ? 'Your gym subscription has expired'
                        : subscriptionStatus.status === 'GRACE_PERIOD'
                          ? `Read-only grace period (${subscriptionStatus.graceDaysRemaining} day(s) left)`
                          : subscriptionStatus.status === 'EXPIRING_SOON'
                            ? `Subscription expiring in ${subscriptionStatus.daysLeft} day(s)`
                            : `Current Plan: ${subscriptionStatus.planName}`}
                    </h2>
                    <Badge
                      tone={
                        subscriptionStatus.status === 'EXPIRED'
                          ? 'rose'
                          : subscriptionStatus.status === 'GRACE_PERIOD' ||
                              subscriptionStatus.status === 'EXPIRING_SOON'
                            ? 'amber'
                            : 'emerald'
                      }
                    >
                      {subscriptionStatus.status.replace('_', ' ')}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs opacity-85">
                    {subscriptionStatus.endDate
                      ? `Last valid date: ${subscriptionStatus.endDate}. Renewing extends your plan immediately without losing remaining days.`
                      : 'Choose a plan below to activate or renew your gym.'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="mt-8 text-center">
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
            Renew Your Gym Subscription
          </h1>
          <p className="mx-auto mt-2 max-w-xl text-sm text-slate-500">
            Select a plan below to restore full read/write access and keep your gym running smoothly.
          </p>
        </div>

        <div className="mt-8">
          {loadingPlans ? (
            <div className="rounded-2xl border border-slate-200 bg-white py-6">
              <PageLoader label="Loading subscription plans..." />
            </div>
          ) : plansError ? (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 px-6 py-8 text-center text-sm font-medium text-rose-700">
              {plansError}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {plans.map((plan) => {
                const isPopular = Boolean(plan.popular)
                return (
                  <div
                    key={plan.planCode}
                    className={`relative flex flex-col rounded-2xl border bg-white p-6 shadow-sm ${
                      isPopular
                        ? 'border-emerald-500 ring-2 ring-emerald-500/20'
                        : 'border-slate-200/80'
                    }`}
                  >
                    {isPopular && (
                      <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-emerald-600 px-3 py-0.5 text-[11px] font-bold tracking-wide text-white uppercase">
                        Most Popular
                      </div>
                    )}
                    <h2 className="text-lg font-bold text-slate-900">{plan.planName}</h2>
                    <p className="mt-1 min-h-[32px] text-xs text-slate-500">{plan.description}</p>
                    <div className="mt-4 flex items-baseline gap-1.5">
                      <span className="text-4xl font-extrabold text-slate-900">
                        {formatINR(plan.price)}
                      </span>
                      <span className="text-xs text-slate-500">
                        / {plan.durationMonths === 1 ? 'month' : `${plan.durationMonths} months`}
                      </span>
                    </div>
                    <p className="mt-2 flex items-center gap-1.5 text-xs text-emerald-700">
                      <Check className="h-3.5 w-3.5" />
                      Full read &amp; write platform access
                    </p>
                    <Button
                      type="button"
                      size="lg"
                      variant={isPopular ? 'primary' : 'secondary'}
                      className="mt-6 w-full"
                      rightIcon={<ArrowRight className="h-4 w-4" />}
                      onClick={() => openCheckout(plan)}
                    >
                      Renew with {plan.planName}
                    </Button>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Secret bypass section */}
        <div className="mx-auto mt-10 max-w-2xl rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 ring-1 ring-amber-200">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Have a secret bypass code?</h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Renew immediately using an authorized bypass code.
              </p>
            </div>
          </div>

          <form onSubmit={handleBypassRenew} className="mt-4 flex flex-col gap-3 sm:flex-row">
            <div className="flex-1">
              <Input
                name="bypassCode"
                type="password"
                value={bypassCode}
                onChange={(e) => {
                  setBypassCode(e.target.value)
                  if (bypassError) setBypassError('')
                }}
                placeholder="Enter secret code"
                error={bypassError}
              />
            </div>
            <Button
              type="submit"
              variant="secondary"
              loading={submittingBypass}
              className="sm:self-start"
              leftIcon={<ShieldCheck className="h-4 w-4" />}
            >
              Verify &amp; Renew
            </Button>
          </form>
        </div>
      </div>

      <Modal
        open={checkoutOpen}
        onClose={() => !submitting && setCheckoutOpen(false)}
        title="Confirm Subscription Renewal"
        subtitle={selectedPlan ? `${selectedPlan.planName} — ${formatINR(selectedPlan.price)}` : undefined}
        size="sm"
      >
        {selectedPlan && (
          <form onSubmit={handleRenewPaid} className="space-y-4">
            <div className="space-y-2">
              {PAYMENT_METHODS.map((method) => (
                <label
                  key={method.value}
                  className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3.5 py-2.5 text-xs font-medium ${
                    paymentMethod === method.value
                      ? 'border-emerald-500 bg-emerald-50/50 text-emerald-900'
                      : 'border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value={method.value}
                    checked={paymentMethod === method.value}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="accent-emerald-600"
                  />
                  <CreditCard className="h-4 w-4 text-slate-400" />
                  {method.label}
                </label>
              ))}
            </div>

            <Input
              label="Transaction / UPI Reference (Optional)"
              value={transactionRef}
              onChange={(e) => setTransactionRef(e.target.value)}
              placeholder="e.g., UPI1234567890"
            />

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" type="button" onClick={() => setCheckoutOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={submitting}>
                Pay {formatINR(selectedPlan.price)} &amp; Renew
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  )
}
