import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { io } from 'socket.io-client'
import { API_BASE_URL, errorMessage } from '../api/client'
import { getEntries } from '../api/endpoints'
import type { LiveAlert, Site } from '../api/types'
import { useAuth } from '../auth/AuthContext'
import { DAY_MS } from '../lib/time'
import { normaliseAlert, normaliseOccupancy } from './normalise'
import { buildReplayEvents } from './replay'

/**
 * One Socket.IO connection for the whole signed-in app.
 *
 *  - `alert`          → prepended to `alerts` (newest first, capped)
 *  - `live_occupancy` → latest count per site in `occupancy`
 *
 * The server pushes events, so the UI never polls. The JWT travels in the
 * handshake `auth` payload, never in the URL.
 *
 * Replay (demo): plays the latest recorded entries/exits for a site through
 * the same alert pipeline, one every ~1.5 s, each flagged `replay`. It never
 * touches live occupancy, which only the server may set.
 */

const MAX_ALERTS = 100
const REPLAY_INTERVAL_MS = 1500

export type ConnectionStatus = 'connecting' | 'live' | 'offline'

export interface ReplayState {
  status: 'idle' | 'loading' | 'playing' | 'error'
  played: number
  total: number
  error?: string
}

interface LiveState {
  status: ConnectionStatus
  alerts: LiveAlert[]
  /** siteId → latest live occupancy. */
  occupancy: Record<string, number>
  /** Alert ids the user has not opened the drawer to see yet. */
  unread: Set<string>
  markAllRead: () => void
  replay: ReplayState
  startReplay: (site: Site) => void
  stopReplay: () => void
}

const LiveContext = createContext<LiveState | null>(null)

export function LiveProvider({ children }: { children: ReactNode }) {
  const { token } = useAuth()
  const [status, setStatus] = useState<ConnectionStatus>('connecting')
  const [alerts, setAlerts] = useState<LiveAlert[]>([])
  const [occupancy, setOccupancy] = useState<Record<string, number>>({})
  const [unread, setUnread] = useState<Set<string>>(() => new Set())
  const [replay, setReplay] = useState<ReplayState>({ status: 'idle', played: 0, total: 0 })
  const replayRun = useRef(0) // bumping it cancels any replay in flight
  const replayTimer = useRef<number | undefined>(undefined)

  const pushAlert = useCallback((alert: LiveAlert) => {
    setAlerts((prev) => [alert, ...prev.filter((a) => a.id !== alert.id)].slice(0, MAX_ALERTS))
    setUnread((prev) => new Set(prev).add(alert.id))
  }, [])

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
      if (alert) pushAlert(alert)
    })

    socket.on('live_occupancy', (payload: unknown) => {
      const update = normaliseOccupancy(payload)
      if (update) setOccupancy((prev) => ({ ...prev, [update.siteId]: update.siteOccupancy }))
    })

    return () => {
      socket.removeAllListeners()
      socket.disconnect()
    }
  }, [token, pushAlert])

  const stopReplay = useCallback(() => {
    replayRun.current++
    window.clearInterval(replayTimer.current)
    setReplay((r) => ({ ...r, status: 'idle' }))
  }, [])

  const startReplay = useCallback(
    async (site: Site) => {
      const run = ++replayRun.current
      window.clearInterval(replayTimer.current)
      setReplay({ status: 'loading', played: 0, total: 0 })
      try {
        // Newest records first: the most recent activity the backend has.
        const hour = Math.floor(Date.now() / 3_600_000) * 3_600_000
        const res = await getEntries({
          siteId: site.siteId,
          fromUtc: hour - 180 * DAY_MS,
          toUtc: hour,
          pageNumber: 1,
          pageSize: 40,
        })
        if (run !== replayRun.current) return // stopped or restarted meanwhile
        const events = buildReplayEvents(res.records, site)
        if (!events.length) throw new Error('No recorded activity to replay for this site.')
        let i = 0
        setReplay({ status: 'playing', played: 0, total: events.length })
        replayTimer.current = window.setInterval(() => {
          if (run !== replayRun.current) return
          pushAlert(events[i])
          i++
          setReplay({ status: i < events.length ? 'playing' : 'idle', played: i, total: events.length })
          if (i >= events.length) window.clearInterval(replayTimer.current)
        }, REPLAY_INTERVAL_MS)
      } catch (err) {
        if (run === replayRun.current) setReplay({ status: 'error', played: 0, total: 0, error: errorMessage(err) })
      }
    },
    [pushAlert],
  )

  // Stop replaying on logout / unmount.
  useEffect(() => () => window.clearInterval(replayTimer.current), [])

  const markAllRead = useCallback(() => setUnread(new Set()), [])

  const value = useMemo(
    () => ({ status, alerts, occupancy, unread, markAllRead, replay, startReplay, stopReplay }),
    [status, alerts, occupancy, unread, markAllRead, replay, startReplay, stopReplay],
  )
  return <LiveContext value={value}>{children}</LiveContext>
}

export function useLive(): LiveState {
  const ctx = use(LiveContext)
  if (!ctx) throw new Error('useLive must be used inside <LiveProvider>')
  return ctx
}
