import { apiClient } from './client'
import type {
  MembershipCreateRequest,
  MembershipRenewRequest,
  MembershipResponse,
  PageResponse,
} from '../types'

export interface MembershipSearchParams {
  search?: string
  status?: string
  page?: number
  size?: number
  sort?: string
}

type RawMembershipResponse = MembershipResponse & {
  membershipId?: number | string | null
  membership_id?: number | string | null
  membershipID?: number | string | null
}

function toPositiveInt(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null
  const str = String(value).trim()
  if (!/^\d+$/.test(str)) return null
  const num = Number(str)
  return Number.isSafeInteger(num) && num > 0 ? num : null
}

function normalizeMembership(raw: RawMembershipResponse): MembershipResponse {
  const resolved =
    toPositiveInt(raw.id) ??
    toPositiveInt(raw.membershipId) ??
    toPositiveInt(raw.membership_id) ??
    toPositiveInt(raw.membershipID)

  if (resolved === null) {
    console.warn('[membershipApi] Membership record is missing numeric id. Keys:', Object.keys(raw), raw)
  }

  return {
    ...raw,
    id: (resolved ?? NaN) as number,
    membershipId: resolved ?? undefined,
    totalMemberships:
      raw.totalMemberships !== undefined && raw.totalMemberships !== null
        ? Number(raw.totalMemberships)
        : undefined,
  }
}

export const membershipApi = {
  async search(params: MembershipSearchParams = {}): Promise<PageResponse<MembershipResponse>> {
    const { data } = await apiClient.get<PageResponse<RawMembershipResponse>>('/api/memberships', {
      params: {
        search: params.search || undefined,
        status: params.status || undefined,
        page: params.page ?? 0,
        size: params.size ?? 10,
        sort: params.sort ?? 'id,desc',
      },
    })
    return {
      ...data,
      content: (data.content ?? []).map(normalizeMembership),
    }
  },

  async getById(id: number): Promise<MembershipResponse> {
    const validId = toPositiveInt(id)
    if (validId === null) {
      throw new Error('Invalid membership ID')
    }
    const { data } = await apiClient.get<RawMembershipResponse>(`/api/memberships/${validId}`)
    return normalizeMembership(data)
  },

  async getByMemberId(memberId: number): Promise<MembershipResponse[]> {
    const validMemberId = toPositiveInt(memberId)
    if (validMemberId === null) {
      throw new Error('Invalid member ID')
    }
    const { data } = await apiClient.get<RawMembershipResponse | RawMembershipResponse[]>(
      `/api/memberships/member/${validMemberId}`,
    )
    const list = Array.isArray(data) ? data : data ? [data] : []
    return list.map(normalizeMembership)
  },

  async create(payload: MembershipCreateRequest): Promise<MembershipResponse> {
    const { data } = await apiClient.post<RawMembershipResponse>('/api/memberships', payload)
    return normalizeMembership(data)
  },

  async renew(id: number, payload: MembershipRenewRequest): Promise<MembershipResponse> {
    const validId = toPositiveInt(id)
    if (validId === null) {
      throw new Error('Invalid membership ID')
    }
    const { data } = await apiClient.post<RawMembershipResponse>(
      `/api/memberships/${validId}/renew`,
      payload,
    )
    return normalizeMembership(data)
  },
}
