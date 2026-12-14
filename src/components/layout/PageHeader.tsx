import { useDashboard } from '../../dashboard/DashboardContext'
import { formatDate, shiftDate, todayIn } from '../../lib/time'
import { CalendarIcon } from './icons'
import styles from './PageHeader.module.scss'

/**
 * Page title + the shared date filter: a segmented control with one-tap
 * "Today" / "Yesterday" and a calendar for any other day (native date input:
 * accessible, and the OS picker on phones).
 */
export function PageHeader({ title }: { title: string }) {
  const { site, date, setDate } = useDashboard()
  const today = todayIn(site?.timezone ?? 'UTC')
  const yesterday = shiftDate(today, -1)
  const custom = date !== today && date !== yesterday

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

      <div className={styles.segmented} role="group" aria-label="Date">
        {[
          { label: 'Today', value: today },
          { label: 'Yesterday', value: yesterday },
        ].map((opt) => (
          <button
            key={opt.label}
            type="button"
            className={styles.segment}
            aria-pressed={date === opt.value}
            onClick={() => setDate(opt.value)}
          >
            {opt.label}
          </button>
        ))}
        <label className={`${styles.segment} ${styles.date}`} data-active={custom || undefined}>
          <CalendarIcon />
          <span>{custom ? formatDate(date) : 'Pick date'}</span>
          <span className="sr-only">Select date</span>
          <input type="date" value={date} max={today} onChange={(e) => e.target.value && setDate(e.target.value)} />
        </label>
      </div>
    </div>
  )
}
