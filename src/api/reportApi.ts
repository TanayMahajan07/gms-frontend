import { apiClient } from './client'
import type { ReportResponse } from '../types'

export const reportApi = {
  async getReport(from?: string, to?: string): Promise<ReportResponse> {
    const { data } = await apiClient.get<ReportResponse>('/api/reports', {
      params: {
        from: from || undefined,
        to: to || undefined,
      },
    })
    return data
  },
}
