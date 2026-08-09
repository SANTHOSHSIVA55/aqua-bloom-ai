import axios from 'axios'

const BASE_URL = import.meta.env.VITE_API_URL || '/api'

const ACCESS_KEY = 'aquabloom_access_token'
const REFRESH_KEY = 'aquabloom_refresh_token'

export const getAccessToken = () => localStorage.getItem(ACCESS_KEY)
export const getRefreshToken = () => localStorage.getItem(REFRESH_KEY)

export const setAuthTokens = ({ access_token, refresh_token }) => {
  localStorage.setItem(ACCESS_KEY, access_token)
  localStorage.setItem(REFRESH_KEY, refresh_token)
}

export const clearAuthTokens = () => {
  localStorage.removeItem(ACCESS_KEY)
  localStorage.removeItem(REFRESH_KEY)
}

// Called when the session can no longer be refreshed (force re-login).
let onSessionExpired = null
export const setSessionExpiredHandler = (handler) => {
  onSessionExpired = handler
}

export const api = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = getAccessToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Normalize API errors so callers can read `error.message` / `error.status`.
export function toError(error) {
  if (error && error.__normalized) return error
  const status = error?.response?.status || 0
  const detail =
    error?.response?.data?.detail ??
    error?.response?.data?.message ??
    error?.message ??
    'Network error — please try again.'
  const normalized = new Error(
    typeof detail === 'string' ? detail : 'Request failed',
  )
  normalized.status = status
  normalized.detail = detail
  normalized.errors = error?.response?.data?.errors
  normalized.__normalized = true
  return normalized
}

let refreshing = null

async function refreshSession() {
  const refreshToken = getRefreshToken()
  if (!refreshToken) {
    throw new Error('No refresh token available')
  }
  if (!refreshing) {
    refreshing = axios
      .post(`${BASE_URL}/auth/refresh`, { refresh_token: refreshToken })
      .then((res) => {
        setAuthTokens(res.data)
        return res.data
      })
      .finally(() => {
        refreshing = null
      })
  }
  return refreshing
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config
    const isAuthCall = original?.url?.includes('/auth/')
    if (
      error.response?.status === 401 &&
      !original._retried &&
      !isAuthCall &&
      getRefreshToken()
    ) {
      original._retried = true
      try {
        await refreshSession()
        original.headers.Authorization = `Bearer ${getAccessToken()}`
        return api(original)
      } catch (refreshError) {
        clearAuthTokens()
        if (onSessionExpired) onSessionExpired()
        return Promise.reject(toError(refreshError))
      }
    }
    return Promise.reject(toError(error))
  },
)
