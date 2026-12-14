import { useDelayedFlag } from '../../hooks/useDelayedFlag'
import styles from './SlowNotice.module.scss'

/** Appears only when loading has lasted a while, so a slow backend doesn't look like a broken page. */
export function SlowNotice({ loading, afterMs = 6000 }: { loading: boolean; afterMs?: number }) {
  const show = useDelayedFlag(loading, afterMs)
  if (!show) return null
  return (
    <p className={styles.notice} role="status">
      <span className={styles.spinner} aria-hidden />
      The data server is responding slowly. Results can take up to a minute; sections will appear as they arrive.
    </p>
  )
}
