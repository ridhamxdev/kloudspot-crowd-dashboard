import { Suspense, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router'
import { useAuth } from '../../auth/AuthContext'
import { useDashboard } from '../../dashboard/DashboardContext'
import { Skeleton } from '../ui/Skeleton'
import { AlertsDrawer } from './AlertsDrawer'
import { BrandMark, EntriesIcon, HomeIcon, LogoutIcon, MenuIcon } from './icons'
import { SiteSelect } from './SiteSelect'
import styles from './AppLayout.module.scss'

const NAV = [
  { to: '/', label: 'Overview', icon: <HomeIcon />, end: true },
  { to: '/entries', label: 'Crowd Entries', icon: <EntriesIcon />, end: false },
]

/** Shell for signed-in pages: sidebar navigation, top bar, and the routed page. */
export function AppLayout() {
  const { user, logout } = useAuth()
  const { site } = useDashboard()
  const location = useLocation()
  const [navOpen, setNavOpen] = useState(false)

  return (
    <div className={styles.shell}>
      <aside className={`${styles.sidebar} ${navOpen ? styles.open : ''}`} aria-label="Main navigation">
        <div className={styles.brand}>
          <BrandMark />
          <span>Crowd&nbsp;Insights</span>
        </div>
        <nav className={styles.nav}>
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={{ pathname: item.to, search: location.search }}
              end={item.end}
              onClick={() => setNavOpen(false)}
              className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ''}`}
            >
              {item.icon}
              {item.label}
            </NavLink>
          ))}
        </nav>
        <button type="button" className={styles.navItem} onClick={() => logout('manual')}>
          <LogoutIcon />
          Logout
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
