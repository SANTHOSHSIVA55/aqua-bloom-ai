import React, { createContext, useContext, useCallback, useEffect, useMemo, useState } from 'react'
import { clearAuthTokens, getRefreshToken, setAuthTokens, setSessionExpiredHandler } from '../api/client'
import { authApi } from '../api/authApi'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [status, setStatus] = useState('loading') // 'loading' | 'authenticated' | 'anonymous'

  const clearSession = useCallback(() => {
    clearAuthTokens()
    setUser(null)
    setStatus('anonymous')
  }, [])

  useEffect(() => {
    setSessionExpiredHandler(clearSession)
    if (!getRefreshToken()) {
      setStatus('anonymous')
      return
    }
    let active = true
    authApi
      .me()
      .then((me) => {
        if (active) {
          setUser(me)
          setStatus('authenticated')
        }
      })
      .catch(() => {
        if (active) clearSession()
      })
    return () => {
      active = false
    }
  }, [clearSession])

  const login = useCallback(async (email, password) => {
    const data = await authApi.login({ email, password })
    setAuthTokens({ access_token: data.access_token, refresh_token: data.refresh_token })
    setUser(data.user)
    setStatus('authenticated')
    return data.user
  }, [])

  const register = useCallback(async (payload) => {
    const data = await authApi.register(payload)
    setAuthTokens({ access_token: data.access_token, refresh_token: data.refresh_token })
    setUser(data.user)
    setStatus('authenticated')
    return data.user
  }, [])

  const logout = useCallback(async () => {
    const refreshToken = getRefreshToken()
    if (refreshToken) await authApi.logout(refreshToken)
    clearSession()
  }, [clearSession])

  const value = useMemo(
    () => ({
      user,
      status,
      isAuthenticated: status === 'authenticated',
      isAuthenticating: status === 'loading',
      login,
      register,
      logout,
    }),
    [user, status, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
