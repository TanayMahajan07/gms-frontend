import React, { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CreditCard,
  Dumbbell,
  KeyRound,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Modal } from '../components/ui/Modal'
import { PageLoader } from '../components/ui/Spinner'
import { storeSubscriptionToken, subscriptionApi } from '../api/subscriptionApi'
import { getErrorMessage } from '../api/client'
import { useToast } from '../context/ToastContext'
import type { SubscriptionPlanResponse } from '../types'

const FEATURES = [
  'Unlimited member registrations & profiles',
  'Membership plans, renewals & expiry alerts',
  'Payment tracking, balances & printable receipts',
  'Revenue reports & dashboard analytics',
  'Role-based access for Owner, Trainer & Staff',
]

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

export function SubscriptionPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const toast = useToast()
  const redirectMessage = (location.state as { message?: string } | null)?.message || ''

  const [plans, setPlans] = useState<SubscriptionPlanResponse[]>([])
  const [loadingPlans, setLoadingPlans] = useState(true)
  const [plansError, setPlansError] = useState('')

  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlanResponse | null>(null)
  const [checkoutOpen, setCheckoutOpen] = useState(false)
  const [paymentMethod, setPaymentMethod] = useState('UPI')
  const [transactionRef, setTransactionRef] = useState('')
  const [submittingCheckout, setSubmittingCheckout] = useState(false)

  const [bypassCode, setBypassCode] = useState('')
  const [bypassError, setBypassError] = useState('')
  const [submittingBypass, setSubmittingBypass] = useState(false)

  useEffect(() => {
    let active = true
    ;(async () => {
      setLoadingPlans(true)
      setPlansError('')
      try {
        const data = await subscriptionApi.getPlans()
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
  }, [])

  const openCheckout = (plan: SubscriptionPlanResponse) => {
    setSelectedPlan(plan)
    setTransactionRef('')
    setCheckoutOpen(true)
  }

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedPlan) return
    setSubmittingCheckout(true)
    try {
      const res = await subscriptionApi.checkout({
        planCode: selectedPlan.planCode,
        paymentMethod,
        transactionReference: transactionRef.trim() || undefined,
      })
      storeSubscriptionToken(res.subscriptionToken)
      setCheckoutOpen(false)
      toast.success(
        `${res.planName} subscription activated!`,
        'Now complete your gym account signup.',
      )
      navigate(`/signup?token=${encodeURIComponent(res.subscriptionToken)}`, {
        state: { subscription: res },
      })
    } catch (err) {
      toast.error('Subscription failed', getErrorMessage(err, 'Please try again.'))
    } finally {
      setSubmittingCheckout(false)
    }
  }

  const handleBypassSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBypassError('')
    if (!bypassCode.trim()) {
      setBypassError('Please enter a secret code.')
      return
    }
    setSubmittingBypass(true)
    try {
      const res = await subscriptionApi.verifyBypass({
        code: bypassCode.trim(),
        planCode: selectedPlan?.planCode,
      })
      storeSubscriptionToken(res.subscriptionToken)
      toast.success('Secret code accepted!', 'Subscription bypassed. Create your gym account now.')
      navigate(`/signup?token=${encodeURIComponent(res.subscriptionToken)}`, {
        state: { subscription: res },
      })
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
              <p className="text-[11px] font-medium text-emerald-600">Gym Subscription Plans</p>
            </div>
          </div>

          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs transition hover:border-slate-300 hover:text-emerald-700"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Sign in
          </Link>
        </div>

        {/* Redirect reason banner */}
        {redirectMessage && (
          <div className="mt-6 flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-3.5 text-sm font-medium text-amber-900">
            <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600" />
            <span>{redirectMessage}</span>
          </div>
        )}

        {/* Hero text */}
        <div className="mt-10 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
            <Sparkles className="h-3.5 w-3.5" />
            Step 1 of 2 — Choose Your Plan
          </span>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            Simple, transparent pricing for your gym
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-sm text-slate-500">
            Select a subscription plan to unlock gym account registration. After subscribing, you
            will be taken directly to the signup page to create your new gym account.
          </p>
        </div>

        {/* Plans grid */}
        <div className="mt-10">
          {loadingPlans ? (
            <div className="rounded-2xl border border-slate-200 bg-white py-6">
              <PageLoader label="Loading subscription plans..." />
            </div>
          ) : plansError ? (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 px-6 py-8 text-center">
              <p className="text-sm font-semibold text-rose-700">{plansError}</p>
              <p className="mt-1 text-xs text-rose-600">
                Make sure the Spring Boot backend is running and the subscription SQL script has
                been executed.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {plans.map((plan) => {
                const monthlyEquivalent = Math.round(plan.price / plan.durationMonths)
                const isPopular = Boolean(plan.popular)
                return (
                  <div
                    key={plan.planCode}
                    className={`relative flex flex-col rounded-2xl border bg-white p-6 shadow-sm transition hover:shadow-md ${
                      isPopular
                        ? 'border-emerald-500 ring-2 ring-emerald-500/20'
                        : 'border-slate-200/80'
                    }`}
                  >
                    {isPopular && (
                      <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-emerald-600 px-3 py-0.5 text-[11px] font-bold tracking-wide text-white uppercase shadow-sm">
                        Most Popular
                      </div>
                    )}

                    <div>
                      <h2 className="text-lg font-bold text-slate-900">{plan.planName}</h2>
                      <p className="mt-1 min-h-[32px] text-xs text-slate-500">
                        {plan.description || `Full platform access for ${plan.durationMonths} month(s)`}
                      </p>

                      <div className="mt-5 flex items-baseline gap-1.5">
                        <span className="text-4xl font-extrabold tracking-tight text-slate-900">
                          {formatINR(plan.price)}
                        </span>
                        <span className="text-xs font-medium text-slate-500">
                          / {plan.durationMonths === 1 ? 'month' : `${plan.durationMonths} months`}
                        </span>
                      </div>

                      <p className="mt-1 text-xs font-medium text-emerald-700">
                        {formatINR(monthlyEquivalent)} per month
                      </p>
                    </div>

                    <ul className="mt-6 flex-1 space-y-2.5 border-t border-slate-100 pt-5">
                      {FEATURES.map((feature) => (
                        <li key={feature} className="flex items-start gap-2 text-xs text-slate-600">
                          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>

                    <Button
                      type="button"
                      size="lg"
                      variant={isPopular ? 'primary' : 'secondary'}
                      className="mt-6 w-full"
                      rightIcon={<ArrowRight className="h-4 w-4" />}
                      onClick={() => openCheckout(plan)}
                    >
                      Subscribe Now
                    </Button>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Secret bypass code section */}
        <div className="mx-auto mt-10 max-w-2xl rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 ring-1 ring-amber-200">
                <KeyRound className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Have a secret bypass code?</h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  Enter an authorized code to bypass subscription payment and proceed directly to
                  gym account signup.
                </p>
              </div>
            </div>
          </div>

          <form onSubmit={handleBypassSubmit} className="mt-4 flex flex-col gap-3 sm:flex-row">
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
              Verify &amp; Bypass
            </Button>
          </form>
        </div>

        <p className="mt-6 text-center text-xs text-slate-400">
          Secure onboarding • Instant gym setup after subscription
        </p>
      </div>

      {/* Checkout Modal */}
      <Modal
        open={checkoutOpen}
        onClose={() => !submittingCheckout && setCheckoutOpen(false)}
        title="Complete Subscription"
        subtitle={
          selectedPlan
            ? `${selectedPlan.planName} Plan — ${formatINR(selectedPlan.price)}`
            : undefined
        }
        size="sm"
      >
        {selectedPlan && (
          <form onSubmit={handleCheckout} className="space-y-4">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-emerald-700">Selected Plan</p>
                  <p className="text-base font-bold text-slate-900">{selectedPlan.planName}</p>
                </div>
                <p className="text-2xl font-extrabold text-emerald-700">
                  {formatINR(selectedPlan.price)}
                </p>
              </div>
              <p className="mt-2 text-[11px] text-emerald-800/80">
                Duration: {selectedPlan.durationMonths} month
                {selectedPlan.durationMonths > 1 ? 's' : ''} • Full GMS access
              </p>
            </div>

            <div>
              <p className="mb-2 text-xs font-medium text-slate-700">Payment Method</p>
              <div className="space-y-2">
                {PAYMENT_METHODS.map((method) => (
                  <label
                    key={method.value}
                    className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3.5 py-2.5 text-xs font-medium transition ${
                      paymentMethod === method.value
                        ? 'border-emerald-500 bg-emerald-50/50 text-emerald-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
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
            </div>

            <Input
              label="Transaction / UPI Reference (Optional)"
              name="transactionReference"
              value={transactionRef}
              onChange={(e) => setTransactionRef(e.target.value)}
              placeholder="e.g., UPI1234567890"
            />

            <p className="rounded-lg bg-slate-50 px-3 py-2 text-[11px] text-slate-500">
              Demo checkout mode: clicking pay confirms this subscription immediately and unlocks
              the gym signup page.
            </p>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="secondary"
                disabled={submittingCheckout}
                onClick={() => setCheckoutOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" loading={submittingCheckout}>
                Pay {formatINR(selectedPlan.price)} &amp; Continue
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  )
}
