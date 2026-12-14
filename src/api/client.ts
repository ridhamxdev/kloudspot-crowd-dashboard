import axios, { AxiosError } from 'axios'

/** Backend origin shared by REST and Socket.IO. Override with `VITE_API_BASE_URL`. */
export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'https://hiring-dev.internal.kloudspot.com').replace(
  /\/+$/,
  '',
)

export const api = axios.create({
  baseURL: `${API_BASE_URL}/api`,
  // The staging analytics endpoints can take close to a minute under load.
  timeout: 90_000,
  headers: { 'Content-Type': 'application/json' },
})

/*
 * The auth layer owns the token; the client only asks for it. This keeps the
 * token out of module-level mutable state that tests or other modules could leak.
 */
let getToken: () => string | null = () => null
let onUnauthorized: () => void = () => {}

export function configureAuth(opts: { getToken: () => string | null; onUnauthorized: () => void }) {
  getToken = opts.getToken
  onUnauthorized = opts.onUnauthorized
}

api.interceptors.request.use((config) => {
  const token = getToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (res) => res,
  (error: AxiosError) => {
    // An expired or revoked token on any protected call ends the session.
    const isLogin = error.config?.url?.includes('/auth/login')
    if (error.response?.status === 401 && !isLogin) onUnauthorized()
    return Promise.reject(error)
  },
)

/** Turns any thrown value into a sentence fit for the UI. */
export function errorMessage(error: unknown): string {
  if (axios.isCancel(error)) return 'Request cancelled.'
  if (error instanceof AxiosError) {
    const data = error.response?.data as { errorMessage?: string; message?: string; error?: string } | undefined
    const serverMsg = data?.errorMessage ?? data?.message ?? data?.error
    if (serverMsg) return serverMsg
    if (error.code === 'ECONNABORTED') return 'The server took too long to respond.'
    if (!error.response) return 'Cannot reach the server. Check your connection.'
    return `Request failed (${error.response.status}).`
  }
  return error instanceof Error ? error.message : 'Something went wrong.'
}
