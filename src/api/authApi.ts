import { apiClient } from './client'
import type {
  GymRegisterWithSubscriptionRequest,
  GymRegisterWithSubscriptionResponse,
  LoginRequest,
  LoginResponse,
  SignupRequest,
  SignupResponse,
} from '../types'

export const authApi = {
  async login(payload: LoginRequest): Promise<LoginResponse> {
    const { data } = await apiClient.post<LoginResponse>('/api/auth/login', payload)
    return data
  },

  async signup(payload: SignupRequest): Promise<SignupResponse> {
    const { data } = await apiClient.post<SignupResponse>('/api/auth/signup', payload)
    return data
  },

  async registerGym(
    payload: GymRegisterWithSubscriptionRequest,
  ): Promise<GymRegisterWithSubscriptionResponse> {
    const { data } = await apiClient.post<GymRegisterWithSubscriptionResponse>(
      '/api/auth/register-gym',
      payload,
    )
    return data
  },
}
