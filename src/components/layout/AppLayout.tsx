import { Suspense, useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router'
import { useAuth } from '../../auth/AuthContext'
import { useDashboard } from '../../dashboard/DashboardContext'
import { Skeleton } from '../ui/Skeleton'
import { AlertsDrawer } from './AlertsDrawer'
import { BrandMark, EntriesIcon, HomeIcon, LogoutIcon, MenuIcon, PinIcon } from './icons'
import { SiteSelect } from './SiteSelect'
import { ThemeToggle } from './ThemeToggle'
import styles from './AppLayout.module.scss'

const NAV = [
  { to: '/', label: 'Overview', icon: <HomeIcon />, end: true },
  { to: '/entries', label: 'Crowd Entries', icon: <EntriesIcon />, end: false },
]

const PIN_KEY = 'cms.sidebarPinned'
/** Hover-to-expand only makes sense with a real pointer on a wide screen. */
const HOVER_QUERY = '(hover: hover) and (pointer: fine) and (min-width: 961px)'
const OPEN_DELAY_MS = 120 // ignore the cursor merely passing over the rail
const CLOSE_DELAY_MS = 250 // forgive brief exits while moving to a link

/**
 * Shell for signed-in pages: sidebar navigation, top bar, and the routed page.
 *
 * Desktop: the sidebar is a slim icon rail that expands over the content on
 * hover or keyboard focus (with hover intent so it never flickers), and can be
 * pinned open. The content keeps a fixed offset, so charts never resize.
 * Mobile: the sidebar is an off-canvas drawer opened from the top bar.
 */
export function AppLayout() {
  const { user, logout } = useAuth()
  const { site } = useDashboard()
  const location = useLocation()
  const [navOpen, setNavOpen] = useState(false)
  const [hovered, setHovered] = useState(false)
  const [pinned, setPinned] = useState(() => localStorage.getItem(PIN_KEY) === '1')
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const hoverTo = (next: boolean) => {
    if (!window.matchMedia?.(HOVER_QUERY).matches) return
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setHovered(next), next ? OPEN_DELAY_MS : CLOSE_DELAY_MS)
  }

  const togglePin = () => {
    setPinned((p) => {
      localStorage.setItem(PIN_KEY, p ? '0' : '1')
      return !p
    })
  }

  const sidebarClass = [
    styles.sidebar,
    navOpen && styles.open,
    (hovered || pinned) && styles.expanded,
    pinned && styles.pinned,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={`${styles.shell} ${pinned ? styles.shellPinned : ''}`}>
      <aside
        className={sidebarClass}
        aria-label="Main navigation"
        onPointerEnter={() => hoverTo(true)}
        onPointerLeave={() => hoverTo(false)}
      >
        <div className={styles.brand}>
          <BrandMark />
          <span className={styles.label}>Crowd&nbsp;Insights</span>
          <button
            type="button"
            className={styles.pin}
            onClick={togglePin}
            aria-pressed={pinned}
            aria-label={pinned ? 'Unpin sidebar' : 'Pin sidebar open'}
            title={pinned ? 'Unpin sidebar' : 'Pin sidebar open'}
          >
            <PinIcon />
          </button>
        </div>
        <nav className={styles.nav}>
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={{ pathname: item.to, search: location.search }}
              end={item.end}
              title={item.label}
              onClick={() => setNavOpen(false)}
              className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ''}`}
            >
              {item.icon}
              <span className={styles.label}>{item.label}</span>
            </NavLink>
          ))}
        </nav>
        <button type="button" className={styles.navItem} onClick={() => logout('manual')} title="Logout">
          <LogoutIcon />
          <span className={styles.label}>Logout</span>
        </button>
      </aside>
      {navOpen && <div className={styles.scrim} onClick={() => setNavOpen(false)} aria-hidden />}

      <div className={styles.main}>
        <header className={styles.topbar}>
          <button
            type="button"
            className={styles.menuButton}
            onClick={() => setNavOpen((o) => !o)}
            aria-label="Toggle navigation"
            aria-expanded={navOpen}
          >
            <MenuIcon />
          </button>
          <h1 className={styles.product}>Crowd Solutions</h1>
          <span className={styles.divider} aria-hidden />
          <SiteSelect />
          <div className={styles.topActions}>
            <ThemeToggle />
            <AlertsDrawer siteId={site?.siteId} timezone={site?.timezone ?? 'UTC'} />
            <span className={styles.avatar} title={user?.name ?? user?.email}>
              {(user?.name ?? user?.email ?? '?').slice(0, 1).toUpperCase()}
            </span>
          </div>
        </header>
        <main className={styles.content}>
          {/* Keyed by path so each page replays its entrance animation. */}
          <div key={location.pathname} className={styles.page}>
            <Suspense fallback={<Skeleton height={480} />}>
              <Outlet />
            </Suspense>
          </div>
        </main>
      </div>
    </div>
  )
}
