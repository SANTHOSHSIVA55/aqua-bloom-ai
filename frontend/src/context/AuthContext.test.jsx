import React from 'react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AuthProvider, useAuth } from './AuthContext'
import { authApi } from '../api/authApi'
import { clearAuthTokens, setAuthTokens } from '../api/client'

vi.mock('../api/authApi', () => ({
  authApi: {
    me: vi.fn(),
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
  },
}))

const user = { id: 1, email: 'admin@aquabloom.ai', full_name: 'Admin', role: 'admin' }

function Probe() {
  const { status, isAuthenticated, user: currentUser, login, logout, register } = useAuth()
  return (
    <div>
      <span data-testid="status">{status}</span>
      <span data-testid="auth">{String(isAuthenticated)}</span>
      <span data-testid="email">{currentUser?.email || 'none'}</span>
      <button onClick={() => login('admin@aquabloom.ai', 'Admin!1234')}>login</button>
      <button onClick={() => register({ email: 'new@aquabloom.ai', full_name: 'New', password: 'Pass!1234' })}>register</button>
      <button onClick={() => logout()}>logout</button>
    </div>
  )
}

beforeEach(() => {
  clearAuthTokens()
  localStorage.clear()
  vi.clearAllMocks()
})

describe('AuthContext', () => {
  it('starts anonymous when no refresh token is stored', async () => {
    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    )
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('anonymous'))
    expect(screen.getByTestId('auth')).toHaveTextContent('false')
    expect(authApi.me).not.toHaveBeenCalled()
  })

  it('restores the session from /auth/me when a refresh token exists', async () => {
    setAuthTokens({ access_token: 'a', refresh_token: 'r' })
    authApi.me.mockResolvedValue(user)
    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    )
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('authenticated'))
    expect(screen.getByTestId('email')).toHaveTextContent('admin@aquabloom.ai')
  })

  it('logs in and logs out', async () => {
    authApi.login.mockResolvedValue({ user, access_token: 'a', refresh_token: 'r' })
    authApi.logout.mockResolvedValue({})
    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    )
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('anonymous'))

    await userEvent.click(screen.getByRole('button', { name: 'login' }))
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('authenticated'))
    expect(screen.getByTestId('email')).toHaveTextContent('admin@aquabloom.ai')

    await userEvent.click(screen.getByRole('button', { name: 'logout' }))
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('anonymous'))
    expect(authApi.logout).toHaveBeenCalled()
  })

  it('registers and sets the session', async () => {
    authApi.register.mockResolvedValue({
      user: { ...user, email: 'new@aquabloom.ai' },
      access_token: 'a',
      refresh_token: 'r',
    })
    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    )
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('anonymous'))

    await userEvent.click(screen.getByRole('button', { name: 'register' }))
    await waitFor(() => expect(screen.getByTestId('email')).toHaveTextContent('new@aquabloom.ai'))
    expect(screen.getByTestId('status')).toHaveTextContent('authenticated')
  })

  it('falls back to anonymous when session restore fails', async () => {
    setAuthTokens({ access_token: 'bad', refresh_token: 'bad' })
    authApi.me.mockRejectedValue({ response: { status: 401, data: { detail: 'Invalid token' } } })
    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    )
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('anonymous'))
  })
})
