import axios, { AxiosError } from 'axios'
import type { ApiErrorResponse, NormalizedApiError } from '../types'

const TOKEN_KEY = 'gms_auth_token'
const USER_KEY = 'gms_auth_user'

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function setStoredAuth(token: string, userJson: string) {
  localStorage.setItem(TOKEN_KEY, token)
  localStorage.setItem(USER_KEY, userJson)
}

export function clearStoredAuth() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}

export function getStoredUserRaw(): string | null {
  try {
    return localStorage.getItem(USER_KEY)
  } catch {
    return null
  }
}

// Empty string in dev uses Vite proxy (/api -> http://localhost:9090)
const baseURL = import.meta.env.VITE_API_BASE_URL || ''

export const apiClient = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
})

let unauthorizedCallback: (() => void) | null = null

export function onUnauthorized(cb: () => void) {
  unauthorizedCallback = cb
}

apiClient.interceptors.request.use((config) => {
  const token = getStoredToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiErrorResponse>) => {
    const status = error.response?.status ?? 0
    const isAuthEndpoint = error.config?.url?.includes('/api/auth/')
    const isMaskedServerError = error.response?.data?.path === '/error'
    if (status === 401 && !isAuthEndpoint && !isMaskedServerError && unauthorizedCallback) {
      unauthorizedCallback()
    }
    return Promise.reject(normalizeApiError(error))
  },
)

export function normalizeApiError(err: unknown): NormalizedApiError {
  if (axios.isAxiosError<ApiErrorResponse>(err)) {
    const status = err.response?.status ?? 0
    const data = err.response?.data

    if (!err.response) {
      return {
        status: 0,
        message: 'Cannot reach the GMS backend server. Make sure Spring Boot is running on port 9090.',
      }
    }

    if (data && typeof data === 'object') {
      if (status === 401 && data.path === '/error') {
        return {
          status: 500,
          message:
            'Backend error occurred (Spring forwarded to /error and SecurityConfig masked it as 401). Check your Spring Boot console logs for the real exception.',
        }
      }
      const validationErrors = data.validationErrors
      const firstValidation =
        validationErrors && Object.values(validationErrors).length > 0
          ? Object.values(validationErrors)[0]
          : undefined
      return {
        status,
        message: firstValidation || data.message || data.error || err.message || 'Request failed',
        validationErrors,
      }
    }

    if (status === 403) {
      return { status, message: 'You do not have permission to perform this action.' }
    }
    if (status === 404) {
      return { status, message: 'Requested record was not found.' }
    }
    return { status, message: err.message || 'Something went wrong.' }
  }

  if (err && typeof err === 'object' && 'message' in err && 'status' in err) {
    return err as NormalizedApiError
  }

  return {
    status: 0,
    message: err instanceof Error ? err.message : 'An unexpected error occurred.',
  }
}

export function getErrorMessage(err: unknown, fallback = 'Something went wrong'): string {
  const norm = normalizeApiError(err)
  return norm.message || fallback
}

export function getValidationErrors(err: unknown): Record<string, string> {
  const norm = normalizeApiError(err)
  return norm.validationErrors ?? {}
}
