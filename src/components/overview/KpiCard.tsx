import type { CSSProperties } from 'react'
import { useCountUp } from '../../hooks/useCountUp'
import { percentChange } from '../../lib/format'
import { Skeleton } from '../ui/Skeleton'
import styles from './KpiCard.module.scss'

interface KpiCardProps {
  label: string
  value: number | undefined
  previous: number | undefined
  format: (n: number) => string
  /** Name of the comparison period, e.g. "yesterday". */
  compareLabel: string
  loading: boolean
  live?: boolean
  index?: number
}

/** Headline number that counts up, with a trend arrow against the comparison period. */
export function KpiCard({ label, value, previous, format, compareLabel, loading, live, index = 0 }: KpiCardProps) {
  const animated = useCountUp(value ?? 0)
  const change = value != null && previous != null ? percentChange(value, previous) : null
  const direction = change == null || Math.abs(change) < 0.5 ? 'flat' : change > 0 ? 'up' : 'down'

  return (
    <article className={`${styles.card} stagger`} style={{ '--i': index } as CSSProperties}>
      <h3 className={styles.label}>
        {label}
        {live && (
          <span className={styles.live} title="Updates in real time">
            <span className={styles.liveDot} aria-hidden /> Live
          </span>
        )}
      </h3>

      {loading ? (
        <>
          <Skeleton width="55%" height={32} style={{ margin: '10px 0 12px' }} />
          <Skeleton width="70%" height={14} />
        </>
      ) : (
        <>
          {/* Screen readers get the final value, not every animation frame. */}
          <p className={styles.value} aria-hidden>
            {format(animated)}
          </p>
          <span className="sr-only">{format(value ?? 0)}</span>
          <p className={`${styles.delta} ${styles[direction]}`}>
            <TrendIcon direction={direction} />
            {change == null
              ? `No data for ${compareLabel}`
              : direction === 'flat'
                ? `Same as ${compareLabel}`
                : `${Math.abs(change).toFixed(0)}% ${change > 0 ? 'more' : 'less'} than ${compareLabel}`}
          </p>
        </>
      )}
    </article>
  )
}

function TrendIcon({ direction }: { direction: 'up' | 'down' | 'flat' }) {
  const d =
    direction === 'up' ? 'M2 12l4-4 3 3 5-6M10 5h4v4' : direction === 'down' ? 'M2 4l4 4 3-3 5 6M10 11h4V7' : 'M2 8h12'
  return (
    <svg className={styles.trend} viewBox="0 0 16 16" width="16" height="16" aria-hidden>
      <path d={d} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
