import React, { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { authApi } from '../api/authApi'
import { meApi } from '../api/meApi'
import { subscriptionApi } from '../api/subscriptionApi'
import {
  clearStoredAuth,
  getStoredToken,
  getStoredUserRaw,
  onUnauthorized,
  setStoredAuth,
} from '../api/client'
import type {
  GymResponse,
  GymSubscriptionStatusResponse,
  LoginRequest,
  LoginResponse,
  ProfileResponse,
} from '../types'

export interface AuthUser {
  userId: number
  username: string
  fullName: string
  role: string
  gymId: number | null
}

interface AuthContextValue {
  user: AuthUser | null
  token: string | null
  gym: GymResponse | null
  subscriptionStatus: GymSubscriptionStatusResponse | null
  isAuthenticated: boolean
  isSuperAdmin: boolean
  hasGym: boolean
  isSubscriptionExpired: boolean
  isGracePeriod: boolean
  currency: string
  dateFormat: string
  loadingGym: boolean
  login: (payload: LoginRequest) => Promise<LoginResponse>
  logout: () => void
  refreshGym: () => Promise<void>
  refreshSubscription: () => Promise<GymSubscriptionStatusResponse | null>
  updateUserFromProfile: (profile: ProfileResponse) => void
  setGymDirect: (gym: GymResponse) => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

function readInitialUser(): AuthUser | null {
  const raw = getStoredUserRaw()
  if (!raw) return null
  try {
    return JSON.parse(raw) as AuthUser
  } catch {
    return null
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(() => getStoredToken())
  const [user, setUser] = useState<AuthUser | null>(() => (getStoredToken() ? readInitialUser() : null))
  const [gym, setGym] = useState<GymResponse | null>(null)
  const [subscriptionStatus, setSubscriptionStatus] = useState<GymSubscriptionStatusResponse | null>(null)
  const [loadingGym, setLoadingGym] = useState(false)

  const logout = useCallback(() => {
    clearStoredAuth()
    setToken(null)
    setUser(null)
    setGym(null)
    setSubscriptionStatus(null)
  }, [])

  useEffect(() => {
    onUnauthorized(() => {
      logout()
    })
  }, [logout])

  const refreshSubscription = useCallback(async () => {
    if (!token || !user?.gymId || user.role === 'SUPER_ADMIN') {
      setSubscriptionStatus(null)
      return null
    }
    try {
      const data = await subscriptionApi.getMyStatus()
      setSubscriptionStatus(data)
      return data
    } catch {
      return null
    }
  }, [token, user?.gymId, user?.role])

  const refreshGym = useCallback(async () => {
    if (!token || !user?.gymId) {
      setGym(null)
      return
    }
    setLoadingGym(true)
    try {
      const data = await meApi.getGym()
      setGym(data)
    } catch {
      // Non-fatal; fallback to defaults INR / dd-MM-yyyy
    } finally {
      setLoadingGym(false)
    }
  }, [token, user?.gymId])

  useEffect(() => {
    if (token && user?.gymId) {
      void refreshGym()
      if (user.role !== 'SUPER_ADMIN') {
        void refreshSubscription()
      }
    }
  }, [token, user?.gymId, user?.role, refreshGym, refreshSubscription])

  const login = useCallback(async (payload: LoginRequest) => {
    const res = await authApi.login(payload)
    const nextUser: AuthUser = {
      userId: res.userId,
      username: res.username,
      fullName: res.fullName,
      role: res.role,
      gymId: res.gymId,
    }
    setStoredAuth(res.accessToken, JSON.stringify(nextUser))
    setToken(res.accessToken)
    setUser(nextUser)
    return res
  }, [])

  const updateUserFromProfile = useCallback(
    (profile: ProfileResponse) => {
      const nextUser: AuthUser = {
        userId: profile.userId,
        username: profile.username,
        fullName: profile.fullName,
        role: profile.role,
        gymId: profile.gymId,
      }
      if (token) {
        setStoredAuth(token, JSON.stringify(nextUser))
      }
      setUser(nextUser)
    },
    [token],
  )

  const setGymDirect = useCallback((nextGym: GymResponse) => {
    setGym(nextGym)
  }, [])

  const isSuperAdmin = user?.role === 'SUPER_ADMIN'
  const isSubscriptionExpired = !isSuperAdmin && Boolean(subscriptionStatus?.blocked)
  const isGracePeriod = !isSuperAdmin && Boolean(subscriptionStatus?.readOnly)

  const value: AuthContextValue = {
    user,
    token,
    gym,
    subscriptionStatus,
    isAuthenticated: Boolean(token && user),
    isSuperAdmin,
    hasGym: Boolean(user?.gymId),
    isSubscriptionExpired,
    isGracePeriod,
    currency: gym?.currency || 'INR',
    dateFormat: gym?.dateFormat || 'dd-MM-yyyy',
    loadingGym,
    login,
    logout,
    refreshGym,
    refreshSubscription,
    updateUserFromProfile,
    setGymDirect,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
