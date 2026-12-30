import { apiClient } from './client'
import type { SuperAdminDashboardResponse } from '../types'

export const superAdminApi = {
  async getOverview(): Promise<SuperAdminDashboardResponse> {
    const { data } = await apiClient.get<SuperAdminDashboardResponse>('/api/superadmin/gyms')
    return data
  },

  async updateGymStatus(
    gymId: number,
    status: 'ACTIVE' | 'INACTIVE',
  ): Promise<{ gymId: number; gymCode: string; status: string }> {
    const { data } = await apiClient.patch<{ gymId: number; gymCode: string; status: string }>(
      `/api/superadmin/gyms/${gymId}/status`,
      { status },
    )
    return data
  },
}
