import { useTheme } from '../../hooks/useTheme'
import { setTheme } from '../../lib/theme'
import styles from './ThemeToggle.module.scss'

/** Sun/moon switch. The icon morphs (sun rays fold away into a crescent) on toggle. */
export function ThemeToggle() {
  const theme = useTheme()
  const dark = theme === 'dark'
  return (
    <button
      type="button"
      className={`${styles.toggle} ${dark ? styles.dark : ''}`}
      onClick={() => setTheme(dark ? 'light' : 'dark')}
      aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
      title={dark ? 'Light theme' : 'Dark theme'}
    >
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden>
        <mask id="theme-moon">
          <rect width="24" height="24" fill="#fff" />
          <circle className={styles.bite} cx="18" cy="6" r="6" fill="#000" />
        </mask>
        <circle className={styles.core} cx="12" cy="12" r="5" fill="currentColor" mask="url(#theme-moon)" />
        <g className={styles.rays} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <path d="M12 1.5v2M12 20.5v2M1.5 12h2M20.5 12h2M4.6 4.6 6 6M18 18l1.4 1.4M4.6 19.4 6 18M18 6l1.4-1.4" />
        </g>
      </svg>
    </button>
  )
}
