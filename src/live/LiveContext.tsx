import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { io } from 'socket.io-client'
import { API_BASE_URL } from '../api/client'
import type { LiveAlert } from '../api/types'
import { useAuth } from '../auth/AuthContext'
import { normaliseAlert, normaliseOccupancy } from './normalise'

/**
 * One Socket.IO connection for the whole signed-in app.
 *
 *  - `alert`          → prepended to `alerts` (newest first, capped)
 *  - `live_occupancy` → latest count per site in `occupancy`
 *
 * The server pushes events, so the UI never polls. The JWT travels in the
 * handshake `auth` payload, never in the URL.
 */

const MAX_ALERTS = 100

export type ConnectionStatus = 'connecting' | 'live' | 'offline'

interface LiveState {
  status: ConnectionStatus
  alerts: LiveAlert[]
  /** siteId → latest live occupancy. */
  occupancy: Record<string, number>
  /** Alert ids the user has not opened the drawer to see yet. */
  unread: Set<string>
  markAllRead: () => void
}

const LiveContext = createContext<LiveState | null>(null)

export function LiveProvider({ children }: { children: ReactNode }) {
  const { token } = useAuth()
  const [status, setStatus] = useState<ConnectionStatus>('connecting')
  const [alerts, setAlerts] = useState<LiveAlert[]>([])
  const [occupancy, setOccupancy] = useState<Record<string, number>>({})
  const [unread, setUnread] = useState<Set<string>>(() => new Set())

  useEffect(() => {
    if (!token) return
    const socket = io(API_BASE_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnectionDelayMax: 10_000,
    })
    socket.on('connect', () => setStatus('live'))
    socket.on('disconnect', () => setStatus('offline'))
    socket.on('connect_error', () => setStatus('offline'))

    socket.on('alert', (payload: unknown) => {
      const alert = normaliseAlert(payload)
      if (!alert) return
      setAlerts((prev) => [alert, ...prev.filter((a) => a.id !== alert.id)].slice(0, MAX_ALERTS))
      setUnread((prev) => new Set(prev).add(alert.id))
    })

    socket.on('live_occupancy', (payload: unknown) => {
      const update = normaliseOccupancy(payload)
      if (update) setOccupancy((prev) => ({ ...prev, [update.siteId]: update.siteOccupancy }))
    })

    return () => {
      socket.removeAllListeners()
      socket.disconnect()
    }
  }, [token])

  const markAllRead = useCallback(() => setUnread(new Set()), [])

  const value = useMemo(
    () => ({ status, alerts, occupancy, unread, markAllRead }),
    [status, alerts, occupancy, unread, markAllRead],
  )
  return <LiveContext value={value}>{children}</LiveContext>
}

export function useLive(): LiveState {
  const ctx = use(LiveContext)
  if (!ctx) throw new Error('useLive must be used inside <LiveProvider>')
  return ctx
}
