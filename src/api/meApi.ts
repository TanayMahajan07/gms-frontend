import { apiClient } from './client'
import type { GymResponse, GymUpdateRequest, ProfileResponse, ProfileUpdateRequest } from '../types'

export const meApi = {
  async getProfile(): Promise<ProfileResponse> {
    const { data } = await apiClient.get<ProfileResponse>('/api/me/profile')
    return data
  },

  async updateProfile(payload: ProfileUpdateRequest): Promise<ProfileResponse> {
    const { data } = await apiClient.put<ProfileResponse>('/api/me/profile', payload)
    return data
  },

  async getGym(): Promise<GymResponse> {
    const { data } = await apiClient.get<GymResponse>('/api/me/gym')
    return data
  },

  async updateGym(payload: GymUpdateRequest): Promise<GymResponse> {
    const { data } = await apiClient.put<GymResponse>('/api/me/gym', payload)
    return data
  },
}
