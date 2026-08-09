import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { toError, getAccessToken, getRefreshToken, setAuthTokens, clearAuthTokens, setSessionExpiredHandler } from '../api/client'

describe('toError', () => {
  it('normalizes an axios-style error to a readable message + status', () => {
    const err = toError({
      response: { status: 404, data: { detail: 'Pond not found' } },
      message: 'Request failed with status code 404',
    })
    expect(err).toBeInstanceOf(Error)
    expect(err.message).toBe('Pond not found')
    expect(err.status).toBe(404)
  })

  it('falls back to a default message for network errors', () => {
    const err = toError(new Error('Network Error'))
    expect(err.message).toBe('Network Error')
  })

  it('falls back when no message is present', () => {
    const err = toError({})
    expect(err.message).toBe('Network error — please try again.')
  })

  it('is idempotent', () => {
    const first = toError({ response: { status: 500, data: { message: 'boom' } } })
    const second = toError(first)
    expect(second).toBe(first)
    expect(second.message).toBe('boom')
  })
})

describe('token storage', () => {
  beforeEach(() => {
    clearAuthTokens()
  })

  afterEach(() => {
    clearAuthTokens()
  })

  it('persists access and refresh tokens in localStorage', () => {
    setAuthTokens({ access_token: 'access-1', refresh_token: 'refresh-1' })
    expect(getAccessToken()).toBe('access-1')
    expect(getRefreshToken()).toBe('refresh-1')
  })

  it('clears tokens on demand', () => {
    setAuthTokens({ access_token: 'a', refresh_token: 'r' })
    clearAuthTokens()
    expect(getAccessToken()).toBeNull()
    expect(getRefreshToken()).toBeNull()
  })

  it('registers a session-expired handler', () => {
    const handler = () => {}
    setSessionExpiredHandler(handler)
    setSessionExpiredHandler(null)
  })
})
