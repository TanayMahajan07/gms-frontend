import { apiClient } from './client'
import type { DashboardResponse } from '../types'

export const dashboardApi = {
  async getDashboard(): Promise<DashboardResponse> {
    const { data } = await apiClient.get<DashboardResponse>('/api/dashboard')
    return data
  },
}
