import { useDashboard } from '../../dashboard/DashboardContext'
import { formatDate, todayIn } from '../../lib/time'
import { CalendarIcon } from './icons'
import styles from './PageHeader.module.scss'

/** Page title + the shared date filter (a native date input: accessible and mobile-friendly). */
export function PageHeader({ title }: { title: string }) {
  const { site, date, isToday, setDate } = useDashboard()
  const today = todayIn(site?.timezone ?? 'UTC')

  return (
    <div className={styles.header}>
      <div className={styles.heading}>
        <h2 className={styles.title}>{title}</h2>
        {site && (
          <p className={styles.subtitle}>
            <span>
              {site.name} · {site.city}, {site.country}
            </span>
            <span className={styles.tz}>Times in {site.timezone}</span>
          </p>
        )}
      </div>

      <div className={styles.filters} role="group" aria-label="Date filter">
        <label className={`${styles.date} ${isToday ? '' : styles.custom}`}>
          <CalendarIcon />
          <span className={styles.dateText}>{isToday ? 'Today' : formatDate(date)}</span>
          <span className="sr-only">Select date</span>
          <input type="date" value={date} max={today} onChange={(e) => e.target.value && setDate(e.target.value)} />
          <svg className={styles.chevron} viewBox="0 0 24 24" width="16" height="16" aria-hidden>
            <path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2" />
          </svg>
        </label>
        {!isToday && (
          <button type="button" className={styles.today} onClick={() => setDate(today)} aria-label="Back to today">
            Today
          </button>
        )}
      </div>
    </div>
  )
}
