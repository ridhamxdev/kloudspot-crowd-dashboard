import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { useLive } from '../../live/LiveContext'
import { formatClock } from '../../lib/time'
import { BellIcon, CloseIcon, PinIcon } from './icons'
import styles from './AlertsDrawer.module.scss'

const dateFmt = new Intl.DateTimeFormat('en-US', { month: 'long', day: '2-digit', year: 'numeric' })

/**
 * Bell + slide-in drawer listing real-time `alert` events for the selected site.
 * The bell shows an unread count and wiggles when a new alert arrives.
 */
export function AlertsDrawer({ siteId, timezone }: { siteId?: string; timezone: string }) {
  const { alerts, unread, markAllRead, status } = useLive()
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
                      {dateFmt.format(a.ts)} <strong>{formatClock(a.ts, timezone)}</strong>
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
