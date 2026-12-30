// ============ Common / API Wrappers ============

export interface ApiSuccessResponse<T> {
  timestamp: string
  status: number
  message: string
  data: T
}

export interface ApiErrorResponse {
  timestamp?: string
  status?: number
  error?: string
  message?: string
  path?: string
  validationErrors?: Record<string, string>
}

export interface PageResponse<T> {
  content: T[]
  totalElements: number
  totalPages: number
  size: number
  number: number
  first: boolean
  last: boolean
  empty: boolean
}

export interface NormalizedApiError {
  status: number
  message: string
  validationErrors?: Record<string, string>
}

// ============ Enums ============

export type Gender = 'MALE' | 'FEMALE' | 'OTHER'
export type DurationUnit = 'DAY' | 'MONTH' | 'YEAR'
export type PaymentMethod = 'CASH' | 'UPI' | 'CARD' | 'BANK_TRANSFER' | 'OTHER'
export type MembershipStatus = 'ACTIVE' | 'EXPIRED' | 'SUSPENDED' | 'CANCELLED'
export type PaymentStatus = 'PAID' | 'PARTIAL' | 'PENDING' | 'REFUNDED' | 'CANCELLED'
export type UserRole = 'SUPER_ADMIN' | 'ADMIN' | 'TRAINER' | 'STAFF'

// ============ Auth ============

export interface LoginRequest {
  username: string
  password: string
}

export interface LoginResponse {
  accessToken: string
  tokenType: string
  expiresIn: number
  userId: number
  username: string
  fullName: string
  role: UserRole | string
  gymId: number | null
}

export interface SignupRequest {
  username: string
  email?: string
  password: string
  firstName: string
  lastName?: string
  mobile?: string
}

export interface SignupResponse {
  userId: number
  username: string
  email: string
  fullName: string
  role: string
}

// ============ Subscriptions & Gym Onboarding ============

export interface SubscriptionPlanResponse {
  id: number
  planCode: string
  planName: string
  durationMonths: number
  price: number
  currency: string
  description: string | null
  popular: boolean
}

export interface SubscriptionCheckoutRequest {
  planCode: string
  paymentMethod: string
  transactionReference?: string
}

export interface SubscriptionBypassRequest {
  code: string
  planCode?: string
}

export interface SubscriptionTokenResponse {
  subscriptionToken: string
  planCode: string
  planName: string
  durationMonths: number
  price: number
  amountPaid: number
  currency: string
  paymentMethod: string
  bypass: boolean
  expiresAt: string
}

export interface GymRegisterWithSubscriptionRequest {
  subscriptionToken: string
  gym: {
    gymCode?: string
    gymName: string
    address?: string
    city?: string
    state?: string
    phone?: string
    email?: string
    currency?: string
    dateFormat?: string
  }
  admin: {
    username: string
    email: string
    password: string
    firstName: string
    lastName?: string
    mobile?: string
  }
}

export interface GymRegisterWithSubscriptionResponse {
  gymId: number
  gymCode: string
  gymName: string
  userId: number
  username: string
  email: string
  fullName: string
  role: string
  planName: string
  startDate: string
  endDate: string
  bypass: boolean
}

export type GymSubscriptionState = 'ACTIVE' | 'EXPIRING_SOON' | 'GRACE_PERIOD' | 'EXPIRED' | 'NONE'

export interface GymSubscriptionStatusResponse {
  status: GymSubscriptionState
  planCode: string | null
  planName: string | null
  durationMonths: number | null
  price: number | null
  amountPaid: number | null
  paymentMethod: string | null
  bypass: boolean
  startDate: string | null
  endDate: string | null
  daysLeft: number | null
  graceDaysRemaining: number
  expiringSoon: boolean
  readOnly: boolean
  blocked: boolean
}

export interface SubscriptionRenewRequest {
  planCode: string
  paymentMethod?: string
  transactionReference?: string
  bypassCode?: string
}

export interface SuperAdminGymSummaryResponse {
  gymId: number
  gymCode: string
  gymName: string
  city: string | null
  state: string | null
  phone: string | null
  email: string | null
  gymStatus: string
  adminUsername: string | null
  adminFullName: string | null
  adminEmail: string | null
  adminMobile: string | null
  latestPlanName: string | null
  latestAmountPaid: number
  totalAmountPaid: number
  subscriptionCount: number
  paymentMethod: string | null
  bypass: boolean
  startDate: string | null
  endDate: string | null
  daysLeft: number | null
  subscriptionStatus: GymSubscriptionState | string
}

export interface SuperAdminSubscriptionRecordResponse {
  id: number
  gymId: number
  gymCode: string | null
  gymName: string
  planCode: string
  planName: string
  durationMonths: number
  amountPaid: number
  paymentMethod: string
  paymentReference: string | null
  bypass: boolean
  startDate: string | null
  endDate: string | null
  status: string
  createdAt: string
}

export interface SuperAdminDashboardResponse {
  totalGyms: number
  activeGyms: number
  expiringSoonGyms: number
  gracePeriodGyms: number
  expiredGyms: number
  totalSubscriptions: number
  totalRevenue: number
  gyms: SuperAdminGymSummaryResponse[]
  subscriptions: SuperAdminSubscriptionRecordResponse[]
}

// ============ Profile & Gym ============

export interface ProfileResponse {
  userId: number
  username: string
  email: string
  firstName: string
  lastName: string | null
  fullName: string
  mobile: string | null
  role: string
  gymId: number | null
}

export interface ProfileUpdateRequest {
  firstName: string
  lastName?: string
  email: string
  mobile?: string
  currentPassword?: string
  newPassword?: string
}

export interface GymResponse {
  gymId: number
  gymCode: string
  gymName: string
  address: string | null
  city: string | null
  state: string | null
  phone: string | null
  email: string | null
  logo: string | null
  currency: string
  dateFormat: string
  status: string
  expiryAlertThresholds: string
  receiptPrefix: string
}

export interface GymUpdateRequest {
  gymName: string
  address?: string
  city?: string
  state?: string
  phone?: string
  email?: string
  logo?: string
  currency: string
  dateFormat: string
  expiryAlertThresholds: string
  receiptPrefix: string
}

// ============ Dashboard ============

export interface DashboardSummary {
  activeCount: number
  expiringSoonCount: number
  expiredNeedingRenewCount: number
  outstandingCount: number
  outstandingAmount: number
  expiryHorizonDays: number
}

export interface DashboardMembershipItem {
  membershipId: number
  membershipCode: string
  memberId: number
  memberCode: string
  memberName: string
  planName: string
  startDate: string
  endDate: string
  daysLeft: number | null
  nearestThresholdBucket: number | null
  membershipStatus: string
}

export interface DashboardResponse {
  summary: DashboardSummary
  expiringSoon: DashboardMembershipItem[]
  expiredNeedingRenew: DashboardMembershipItem[]
}

// ============ Members ============

export interface MemberRequest {
  firstName: string
  lastName: string
  gender?: Gender | ''
  dateOfBirth?: string
  mobile?: string
  email?: string
  address?: string
  city?: string
  emergencyContactName?: string
  emergencyContactNumber?: string
  joiningDate: string
  profilePhoto?: string
  active?: boolean
  remarks?: string
}

export interface MemberResponse {
  id: number
  memberCode: string
  gymId: number
  firstName: string
  lastName: string
  gender: Gender | null
  dateOfBirth: string | null
  mobile: string | null
  email: string | null
  address: string | null
  city: string | null
  emergencyContactName: string | null
  emergencyContactNumber: string | null
  joiningDate: string
  profilePhoto: string | null
  active: boolean
  remarks: string | null
  createdAt: string
  updatedAt: string
  createdBy: number | null
  updatedBy: number | null
}

// ============ Plans ============

export interface PlanRequest {
  planName: string
  duration: number
  durationUnit: DurationUnit
  price: number
  description?: string
  active?: boolean
}

export interface PlanResponse {
  id: number
  gymId: number
  planName: string
  duration: number
  durationUnit: DurationUnit
  price: number
  description: string | null
  active: boolean
  createdAt: string
  updatedAt: string
}

// ============ Memberships ============

export interface MembershipCreateRequest {
  memberId: number
  planId: number
  startDate: string
  amount?: number
}

export interface MembershipRenewRequest {
  planId: number
  amount?: number
}

export interface MembershipResponse {
  id: number
  membershipId?: number
  membershipCode: string
  gymId?: number
  memberId: number
  memberCode: string
  memberName: string
  planId: number
  planName: string
  startDate: string
  endDate: string
  amount: number
  membershipStatus: string
  membershipStatusId?: number
  totalMemberships?: number
  createdAt?: string
}

// ============ Payments ============

export interface PaymentCreateRequest {
  membershipId: number
  amount: number
  paymentDate: string
  paymentMethod: PaymentMethod
  transactionReference?: string
  remarks?: string
}

export interface PaymentResponse {
  id: number
  paymentReference: string
  gymId: number
  memberId: number
  memberCode: string
  memberName: string
  membershipId: number
  membershipCode: string
  amount: number
  paymentDate: string
  paymentMethod: PaymentMethod | string
  paymentStatus: string
  paymentStatusId: number
  transactionReference: string | null
  remarks: string | null
  createdAt: string
  amountDue: number | null
  amountPaid: number | null
  balance: number | null
}

export interface MembershipPaymentSummaryResponse {
  membershipId: number
  membershipCode: string
  memberId: number
  memberCode: string
  memberName: string
  planName: string
  amountDue: number
  amountPaid: number
  balance: number
}

// ============ Reports ============

export interface ReportMethodTotal {
  method: string
  total: number
  count: number
}

export interface ReportDayTotal {
  date: string
  total: number
  count: number
}

export interface ReportOutstandingItem {
  membershipId: number
  membershipCode: string
  memberCode: string
  memberName: string
  amountDue: number
  amountPaid: number
  balance: number
}

export interface ReportMembershipSnapshot {
  activeCount: number
  expiringSoonCount: number
  expiredNeedingRenewCount: number
  expiryHorizonDays: number
}

export interface ReportResponse {
  from: string
  to: string
  collectionTotal: number
  byMethod: ReportMethodTotal[]
  byDay: ReportDayTotal[]
  outstandingTotal: number
  outstandingCount: number
  outstanding: ReportOutstandingItem[]
  membershipSnapshot: ReportMembershipSnapshot
}

// ============ Super Admin ============

export interface CreateGymWithAdminRequest {
  gym: {
    gymCode: string
    gymName: string
    address?: string
    city?: string
    state?: string
    phone?: string
    email?: string
    currency?: string
    dateFormat?: string
  }
  admin: {
    username: string
    email: string
    password: string
    firstName: string
    lastName?: string
    mobile?: string
  }
}

export interface CreateGymWithAdminResponse {
  gymId: number
  gymCode: string
  gymName: string
  gymStatus: string
  adminId: number
  adminUsername: string
  adminEmail: string
  adminFullName: string
  adminRole: string
}
