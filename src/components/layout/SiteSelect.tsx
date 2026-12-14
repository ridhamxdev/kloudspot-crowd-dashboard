import { useDashboard } from '../../dashboard/DashboardContext'
import { Skeleton } from '../ui/Skeleton'
import { PinIcon } from './icons'
import styles from './SiteSelect.module.scss'

/** Site switcher in the top bar. A native <select> keeps keyboard and screen-reader support for free. */
export function SiteSelect() {
  const { sites, site, setSite, sitesLoading, sitesError, reloadSites } = useDashboard()

  if (sitesLoading && !sites.length) return <Skeleton width={180} height={36} />
  if (sitesError)
    return (
      <button type="button" className={styles.retry} onClick={reloadSites}>
        Couldn’t load sites · Retry
      </button>
    )

  return (
    <label className={styles.select}>
      <PinIcon />
      <span className="sr-only">Site</span>
      <select value={site?.siteId ?? ''} onChange={(e) => setSite(e.target.value)}>
        {sites.map((s) => (
          <option key={s.siteId} value={s.siteId}>
            {s.name}
          </option>
        ))}
      </select>
    </label>
  )
}
