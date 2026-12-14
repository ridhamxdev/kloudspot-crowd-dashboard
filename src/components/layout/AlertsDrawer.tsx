import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import type { Site } from '../../api/types'
import { useLive } from '../../live/LiveContext'
import { formatClock } from '../../lib/time'
import { BellIcon, CloseIcon, PinIcon } from './icons'
import styles from './AlertsDrawer.module.scss'

/** "October 30, 2026" in the site's zone (not the browser's). */
const formatDay = (utc: number, timeZone: string) =>
  new Intl.DateTimeFormat('en-US', { timeZone, month: 'long', day: '2-digit', year: 'numeric' }).format(utc)

/**
 * Bell + slide-in drawer listing real-time `alert` events for the selected site.
 * The bell shows an unread count and wiggles when a new alert arrives.
 */
export function AlertsDrawer({ site }: { site: Site | null }) {
  const { alerts, unread, markAllRead, status, replay, startReplay, stopReplay } = useLive()
  const siteId = site?.siteId
  const timezone = site?.timezone ?? 'UTC'
  const replaying = replay.status === 'loading' || replay.status === 'playing'
  const [open, setOpen] = useState(false)
  const closeRef = useRef<HTMLButtonElement>(null)
  const bellRef = useRef<HTMLButtonElement>(null)

  const siteAlerts = alerts.filter((a) => a.siteId === siteId)
  const unreadCount = siteAlerts.filter((a) => unread.has(a.id)).length
  const newestId = siteAlerts[0]?.id

  const close = useCallback(() => {
    setOpen(false)
    markAllRead()
    bellRef.current?.focus()
  }, [markAllRead])

  // Escape closes; focus moves into the drawer on open and back to the bell on close.
  useEffect(() => {
    if (!open) return
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, close])

  return (
    <>
      <button
        ref={bellRef}
        type="button"
        // Re-keying on the newest alert restarts the wiggle animation.
        key={newestId}
        className={`${styles.bell} ${unreadCount ? styles.ring : ''}`}
        onClick={() => setOpen(true)}
        aria-label={`Alerts${unreadCount ? `, ${unreadCount} unread` : ''}`}
        aria-haspopup="dialog"
      >
        <BellIcon />
        {unreadCount > 0 && <span className={styles.badge}>{unreadCount > 99 ? '99+' : unreadCount}</span>}
      </button>

      {/*
        Portalled to <body>: the top bar uses backdrop-filter, which would make it the
        containing block for these fixed-position layers and squash them to its height.
      */}
      {createPortal(
        <>
          {open && <div className={styles.scrim} onClick={close} aria-hidden />}
          <aside
            className={`${styles.drawer} ${open ? styles.open : ''}`}
            role="dialog"
            aria-modal="true"
            aria-label="Alerts"
            aria-hidden={!open}
            inert={!open}
          >
            <header className={styles.header}>
              <h2>Alerts</h2>
              <span className={`${styles.status} ${styles[status] ?? ''}`}>
                <span className={styles.statusDot} aria-hidden />
                {status === 'live' ? 'Live' : status === 'connecting' ? 'Connecting…' : 'Offline'}
              </span>
              <button ref={closeRef} type="button" className={styles.close} onClick={close} aria-label="Close alerts">
                <CloseIcon />
              </button>
            </header>

            {/* Demo aid: the backend simulator is often idle, so offer a clearly labelled replay. */}
            <div className={styles.replay}>
              <p>
                {replay.status === 'loading'
                  ? 'Loading recorded activity… (the data server can be slow)'
                  : replay.status === 'playing'
                    ? `Replaying recorded events · ${replay.played}/${replay.total}`
                    : replay.status === 'error'
                      ? replay.error
                      : 'No live events? Replay this site’s latest recorded activity.'}
              </p>
              <button
                type="button"
                className={styles.replayButton}
                onClick={() => (replaying ? stopReplay() : site && startReplay(site))}
                disabled={!site}
              >
                {replaying ? '■ Stop' : '▶ Replay'}
              </button>
              {replay.status === 'playing' && (
                <span
                  className={styles.replayProgress}
                  style={{ transform: `scaleX(${replay.total ? replay.played / replay.total : 0})` }}
                  aria-hidden
                />
              )}
            </div>

            {siteAlerts.length === 0 ? (
              <p className={styles.empty}>
                No alerts yet. Entry and exit alerts for this site appear here in real time.
              </p>
            ) : (
              <ol className={styles.list} aria-live="polite">
                {siteAlerts.map((a, i) => (
                  <li
                    key={a.id}
                    className={`${styles.item} ${unread.has(a.id) ? styles.unread : ''}`}
                    style={{ '--i': Math.min(i, 10) } as CSSProperties}
                  >
                    <p className={styles.time}>
                      {formatDay(a.ts, timezone)} <strong>{formatClock(a.ts, timezone)}</strong>
                      {a.replay && <span className={styles.replayTag}>Replay</span>}
                    </p>
                    <p className={styles.what}>
                      {a.personName ?? 'Visitor'} {a.action === 'entry' ? 'Entered' : 'Exited'}
                    </p>
                    <p className={styles.zone}>
                      <PinIcon /> {a.zoneName}
                      <span className={`${styles.severity} ${styles[a.severity]}`}>{a.severity}</span>
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </aside>
        </>,
        document.body,
      )}
    </>
  )
}
