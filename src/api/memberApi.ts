import { apiClient } from './client'
import type { ApiSuccessResponse, MemberRequest, MemberResponse, PageResponse } from '../types'

export interface MemberSearchParams {
  search?: string
  active?: boolean
  page?: number
  size?: number
  sort?: string
}

export const memberApi = {
  async search(params: MemberSearchParams = {}): Promise<PageResponse<MemberResponse>> {
    const { data } = await apiClient.get<ApiSuccessResponse<PageResponse<MemberResponse>>>('/api/members', {
      params: {
        search: params.search || undefined,
        active: params.active !== undefined ? params.active : undefined,
        page: params.page ?? 0,
        size: params.size ?? 10,
        sort: params.sort ?? 'id,desc',
      },
    })
    return data.data
  },

  async getById(id: number): Promise<MemberResponse> {
    const { data } = await apiClient.get<ApiSuccessResponse<MemberResponse>>(`/api/members/${id}`)
    return data.data
  },

  async getByCode(memberCode: string): Promise<MemberResponse> {
    const { data } = await apiClient.get<ApiSuccessResponse<MemberResponse>>(
      `/api/members/code/${encodeURIComponent(memberCode.trim())}`,
    )
    return data.data
  },

  async create(payload: MemberRequest): Promise<MemberResponse> {
    const { data } = await apiClient.post<ApiSuccessResponse<MemberResponse>>('/api/members', payload)
    return data.data
  },

  async update(id: number, payload: MemberRequest): Promise<MemberResponse> {
    const { data } = await apiClient.put<ApiSuccessResponse<MemberResponse>>(`/api/members/${id}`, payload)
    return data.data
  },

  async updateStatus(id: number, active: boolean): Promise<MemberResponse> {
    const { data } = await apiClient.patch<ApiSuccessResponse<MemberResponse>>(
      `/api/members/${id}/status`,
      null,
      { params: { active } },
    )
    return data.data
  },

  async deactivate(id: number): Promise<void> {
    await apiClient.delete(`/api/members/${id}`)
  },
}
