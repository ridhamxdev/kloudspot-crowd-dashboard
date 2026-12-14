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
      <div>
        <h2 className={styles.title}>{title}</h2>
        {site && (
          <p className={styles.subtitle}>
            {site.name} · {site.city}, {site.country} · times in {site.timezone}
          </p>
        )}
      </div>
      <div className={styles.filters}>
        {!isToday && (
          <button type="button" className={styles.today} onClick={() => setDate(today)}>
            Back to today
          </button>
        )}
        <label className={styles.date}>
          <CalendarIcon />
          <span className={styles.dateText}>{isToday ? 'Today' : formatDate(date)}</span>
          <span className="sr-only">Select date</span>
          <input type="date" value={date} max={today} onChange={(e) => e.target.value && setDate(e.target.value)} />
        </label>
      </div>
    </div>
  )
}
