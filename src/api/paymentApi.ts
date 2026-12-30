import { apiClient } from './client'
import type {
  MembershipPaymentSummaryResponse,
  PageResponse,
  PaymentCreateRequest,
  PaymentResponse,
} from '../types'

export interface PaymentSearchParams {
  search?: string
  status?: string
  page?: number
  size?: number
  sort?: string
}

export const paymentApi = {
  async search(params: PaymentSearchParams = {}): Promise<PageResponse<PaymentResponse>> {
    const { data } = await apiClient.get<PageResponse<PaymentResponse>>('/api/payments', {
      params: {
        search: params.search || undefined,
        status: params.status || undefined,
        page: params.page ?? 0,
        size: params.size ?? 10,
        sort: params.sort ?? 'id,desc',
      },
    })
    return data
  },

  async getById(id: number): Promise<PaymentResponse> {
    const { data } = await apiClient.get<PaymentResponse>(`/api/payments/${id}`)
    return data
  },

  async getMembershipSummary(membershipId: number): Promise<MembershipPaymentSummaryResponse> {
    if (!Number.isSafeInteger(membershipId) || membershipId <= 0) {
      throw new Error('Invalid membership selected')
    }
    const { data } = await apiClient.get<MembershipPaymentSummaryResponse>(
      `/api/payments/membership/${membershipId}/summary`,
    )
    return data
  },

  async create(payload: PaymentCreateRequest): Promise<PaymentResponse> {
    const { data } = await apiClient.post<PaymentResponse>('/api/payments', payload)
    return data
  },
}
