import { createContext, use, useCallback, useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from 'react'
import { configureAuth } from '../api/client'
import { clearAnalyticsCache, login as loginRequest } from '../api/endpoints'
import { decodeToken, isExpired, type TokenClaims } from './jwt'

/*
 * Session lifecycle:
 *  - The token lives in sessionStorage. It survives a refresh but not the tab,
 *    and it is never logged or put in a URL.
 *  - A timer logs the user out the moment the JWT's `exp` passes (tokens last 1h).
 *  - Any 401 from a protected endpoint also ends the session (see api/client.ts).
 */

const STORAGE_KEY = 'cms.token'

export type LogoutReason = 'manual' | 'expired'

interface AuthState {
  token: string | null
  user: TokenClaims | null
  /** Why the last session ended; the login page shows a notice for 'expired'. */
  logoutReason: LogoutReason | null
  login: (email: string, password: string) => Promise<void>
  logout: (reason?: LogoutReason) => void
}

const AuthContext = createContext<AuthState | null>(null)

function readStoredToken(): string | null {
  const token = sessionStorage.getItem(STORAGE_KEY)
  const claims = token ? decodeToken(token) : null
  if (!token || !claims || isExpired(claims)) {
    sessionStorage.removeItem(STORAGE_KEY)
    return null
  }
  return token
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(readStoredToken)
  const [logoutReason, setLogoutReason] = useState<LogoutReason | null>(null)
  const user = useMemo(() => (token ? decodeToken(token) : null), [token])

  const logout = useCallback((reason: LogoutReason = 'manual') => {
    sessionStorage.removeItem(STORAGE_KEY)
    clearAnalyticsCache()
    setToken(null)
    setLogoutReason(reason)
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    const next = await loginRequest(email.trim(), password)
    if (!decodeToken(next)) throw new Error('The server returned an invalid session token.')
    sessionStorage.setItem(STORAGE_KEY, next)
    setLogoutReason(null)
    setToken(next)
  }, [])

  // Wire the HTTP client to this session. A layout effect runs before any child's
  // useEffect, so no page can fire a request before the token getter exists.
  useLayoutEffect(() => {
    configureAuth({
      getToken: () => sessionStorage.getItem(STORAGE_KEY),
      onUnauthorized: () => logout('expired'),
    })
  }, [logout])

  // Auto-logout exactly when the token expires.
  useEffect(() => {
    if (!user) return
    const ms = user.exp * 1000 - Date.now()
    const id = window.setTimeout(() => logout('expired'), Math.max(0, ms))
    return () => window.clearTimeout(id)
  }, [user, logout])

  const value = useMemo(
    () => ({ token, user, logoutReason, login, logout }),
    [token, user, logoutReason, login, logout],
  )
  return <AuthContext value={value}>{children}</AuthContext>
}

export function useAuth(): AuthState {
  const ctx = use(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
