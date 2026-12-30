import { apiClient } from './client'
import type {
  GymSubscriptionStatusResponse,
  SubscriptionBypassRequest,
  SubscriptionCheckoutRequest,
  SubscriptionPlanResponse,
  SubscriptionRenewRequest,
  SubscriptionTokenResponse,
} from '../types'

export const SUBSCRIPTION_TOKEN_KEY = 'gms_pending_subscription_token'

export function storeSubscriptionToken(token: string) {
  try {
    sessionStorage.setItem(SUBSCRIPTION_TOKEN_KEY, token)
  } catch {
    // ignore storage errors
  }
}

export function getStoredSubscriptionToken(): string | null {
  try {
    return sessionStorage.getItem(SUBSCRIPTION_TOKEN_KEY)
  } catch {
    return null
  }
}

export function clearSubscriptionToken() {
  try {
    sessionStorage.removeItem(SUBSCRIPTION_TOKEN_KEY)
  } catch {
    // ignore storage errors
  }
}

export const subscriptionApi = {
  async getPlans(): Promise<SubscriptionPlanResponse[]> {
    const { data } = await apiClient.get<SubscriptionPlanResponse[]>('/api/subscriptions/plans')
    return data
  },

  async checkout(payload: SubscriptionCheckoutRequest): Promise<SubscriptionTokenResponse> {
    const { data } = await apiClient.post<SubscriptionTokenResponse>(
      '/api/subscriptions/checkout',
      payload,
    )
    return data
  },

  async verifyBypass(payload: SubscriptionBypassRequest): Promise<SubscriptionTokenResponse> {
    const { data } = await apiClient.post<SubscriptionTokenResponse>(
      '/api/subscriptions/verify-bypass',
      payload,
    )
    return data
  },

  async verifyToken(token: string): Promise<SubscriptionTokenResponse> {
    const { data } = await apiClient.get<SubscriptionTokenResponse>(
      '/api/subscriptions/verify-token',
      { params: { token } },
    )
    return data
  },

  async getMyStatus(): Promise<GymSubscriptionStatusResponse> {
    const { data } = await apiClient.get<GymSubscriptionStatusResponse>(
      '/api/subscriptions/my-status',
    )
    return data
  },

  async renew(payload: SubscriptionRenewRequest): Promise<GymSubscriptionStatusResponse> {
    const { data } = await apiClient.post<GymSubscriptionStatusResponse>(
      '/api/subscriptions/renew',
      payload,
    )
    return data
  },
}
