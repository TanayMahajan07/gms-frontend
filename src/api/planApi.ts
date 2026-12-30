import { apiClient } from './client'
import type { PageResponse, PlanRequest, PlanResponse } from '../types'

export interface PlanSearchParams {
  search?: string
  active?: boolean
  page?: number
  size?: number
  sort?: string
}

export const planApi = {
  async search(params: PlanSearchParams = {}): Promise<PageResponse<PlanResponse>> {
    const { data } = await apiClient.get<PageResponse<PlanResponse>>('/api/plans', {
      params: {
        search: params.search || undefined,
        active: params.active !== undefined ? params.active : undefined,
        page: params.page ?? 0,
        size: params.size ?? 12,
        sort: params.sort ?? 'id,desc',
      },
    })
    return data
  },

  async listActive(): Promise<PlanResponse[]> {
    const { data } = await apiClient.get<PlanResponse[]>('/api/plans/active')
    return data
  },

  async getById(id: number): Promise<PlanResponse> {
    const { data } = await apiClient.get<PlanResponse>(`/api/plans/${id}`)
    return data
  },

  async create(payload: PlanRequest): Promise<PlanResponse> {
    const { data } = await apiClient.post<PlanResponse>('/api/plans', payload)
    return data
  },

  async update(id: number, payload: PlanRequest): Promise<PlanResponse> {
    const { data } = await apiClient.put<PlanResponse>(`/api/plans/${id}`, payload)
    return data
  },

  async updateStatus(id: number, active: boolean): Promise<PlanResponse> {
    const { data } = await apiClient.patch<PlanResponse>(`/api/plans/${id}/status`, null, {
      params: { active },
    })
    return data
  },
}
