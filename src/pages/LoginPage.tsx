import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Dumbbell, Eye, EyeOff, ArrowRight, ShieldCheck, Activity, CreditCard } from 'lucide-react'
import { Input } from '../components/ui/Input'
import { Button } from '../components/ui/Button'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { subscriptionApi } from '../api/subscriptionApi'
import { getErrorMessage, normalizeApiError } from '../api/client'

export function LoginPage() {
  const { login, logout } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!username.trim() || !password) {
      setError('Please enter both username and password.')
      return
    }
    setLoading(true)
    try {
      const res = await login({ username: username.trim(), password })

      // Enforce subscription check for non-SUPER_ADMIN gym users
      if (res.role !== 'SUPER_ADMIN' && res.gymId) {
        try {
          const subStatus = await subscriptionApi.getMyStatus()
          if (subStatus.status === 'NONE') {
            logout()
            const msg = 'No subscription found for your gym. Please subscribe to continue.'
            setError(msg)
            toast.error('Subscription required', msg)
            navigate('/subscribe', { replace: true, state: { message: msg } })
            return
          }
          if (subStatus.status === 'EXPIRED' || subStatus.blocked) {
            const msg = 'Your gym subscription has expired. Please renew your plan to continue.'
            setError(msg)
            toast.error('Subscription expired', msg)
            navigate('/renew', { replace: true, state: { message: msg } })
            return
          }
        } catch {
          // If status check fails unexpectedly, continue to protected routes
        }
      }

      toast.success(`Welcome back, ${res.fullName || res.username}!`)
      if (res.role === 'SUPER_ADMIN' && !res.gymId) {
        navigate('/superadmin/gyms', { replace: true })
      } else if (res.gymId) {
        navigate('/dashboard', { replace: true })
      } else {
        navigate('/profile', { replace: true })
      }
    } catch (err) {
      const norm = normalizeApiError(err)
      const msg = getErrorMessage(err, 'Invalid username or password.')
      setError(msg)
      if (norm.status === 403 && msg.toLowerCase().includes('no subscription')) {
        toast.error('Subscription required', msg)
        navigate('/subscribe', { replace: true, state: { message: msg } })
      } else if (norm.status === 403 && msg.toLowerCase().includes('expired')) {
        toast.error('Subscription expired', msg)
        navigate('/subscribe', { replace: true, state: { message: msg } })
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Left branding panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-slate-950 p-12 text-white lg:flex">
        <div
          className="pointer-events-none absolute -top-32 -right-32 h-[420px] w-[420px] rounded-full bg-emerald-500/20 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-32 -left-32 h-[360px] w-[360px] rounded-full bg-teal-500/15 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 shadow-lg shadow-emerald-500/25">
            <Dumbbell className="h-5 w-5 text-white" />
          </div>
          <div>
            <p className="text-lg font-bold tracking-tight">PulseGMS</p>
            <p className="text-[11px] font-medium text-emerald-400">Gym Management Platform</p>
          </div>
        </div>

        <div className="relative max-w-md space-y-6">
          <h1 className="text-4xl leading-tight font-extrabold tracking-tight">
            Run your gym with <span className="text-emerald-400">total clarity.</span>
          </h1>
          <p className="text-sm leading-relaxed text-slate-400">
            Manage members, plans, renewals, partial or full payments, expiry alerts, and revenue
            analytics — all seamlessly connected to your Spring Boot GMS backend.
          </p>

          <div className="space-y-3 pt-2">
            {[
              {
                icon: Activity,
                title: 'Live Expiry Alerts',
                desc: 'Track upcoming expiries and renew in one click.',
              },
              {
                icon: CreditCard,
                title: 'Smart Payment Tracking',
                desc: 'Automatic balances, partial payments, and printable receipts.',
              },
              {
                icon: ShieldCheck,
                title: 'Multi-Gym Role Access',
                desc: 'Tailored workflows for Super Admin, Gym Owners & Staff.',
              },
            ].map(({ icon: Icon, title, desc }) => (
              <div
                key={title}
                className="flex items-start gap-3.5 rounded-xl border border-slate-800/80 bg-slate-900/60 p-3.5 backdrop-blur"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
                  <Icon className="h-4.5 w-4.5" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-white">{title}</p>
                  <p className="mt-0.5 text-xs text-slate-400">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="relative text-xs text-slate-500">
          Connected to GMS REST API • Spring Boot &amp; MySQL
        </p>
      </div>

      {/* Right login form */}
      <div className="flex flex-col items-center justify-center bg-slate-50 px-6 py-12 sm:px-10">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white">
              <Dumbbell className="h-5 w-5" />
            </div>
            <div>
              <p className="text-base font-bold text-slate-900">PulseGMS</p>
              <p className="text-xs text-slate-500">Gym Management System</p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-8 shadow-sm">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">Sign in</h2>
            <p className="mt-1.5 text-sm text-slate-500">
              Enter your account credentials to access your dashboard.
            </p>

            {error && (
              <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <Input
                label="Username"
                name="username"
                autoComplete="username"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g., superadmin or your username"
              />

              <div>
                <label
                  htmlFor="login-password"
                  className="mb-1.5 block text-xs font-medium tracking-wide text-slate-700"
                >
                  Password<span className="ml-0.5 text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 pr-10 text-sm text-slate-900 placeholder:text-slate-400 transition hover:border-slate-300 focus:border-emerald-500 focus:outline-none focus:ring-3 focus:ring-emerald-500/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label="Toggle password visibility"
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                size="lg"
                loading={loading}
                className="w-full"
                rightIcon={<ArrowRight className="h-4 w-4" />}
              >
                Sign in to PulseGMS
              </Button>
            </form>

            <p className="mt-6 text-center text-xs text-slate-500">
              New member?{' '}
              <Link
                to="/subscribe"
                className="font-semibold text-emerald-600 hover:text-emerald-700 hover:underline"
              >
                Subscribe now
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
