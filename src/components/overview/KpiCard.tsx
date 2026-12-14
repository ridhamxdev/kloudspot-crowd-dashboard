import type { CSSProperties, ReactNode } from 'react'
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
  /** Small supporting line under the number (e.g. "≈ 310 per hour"). */
  caption?: ReactNode
  /** Large variant with room for a trend (`children`). */
  hero?: boolean
  children?: ReactNode
  className?: string
  index?: number
}

/** Headline number that counts up, with a coloured change badge against the comparison period. */
export function KpiCard({
  label,
  value,
  previous,
  format,
  compareLabel,
  loading,
  live,
  caption,
  hero,
  children,
  className,
  index = 0,
}: KpiCardProps) {
  const animated = useCountUp(value ?? 0)
  const change = value != null && previous != null ? percentChange(value, previous) : null
  const direction = change == null || Math.abs(change) < 0.5 ? 'flat' : change > 0 ? 'up' : 'down'

  return (
    <article
      className={`${styles.card} ${hero ? styles.hero : ''} ${className ?? ''} stagger`}
      style={{ '--i': index } as CSSProperties}
    >
      <header className={styles.head}>
        <h3 className={styles.label}>{label}</h3>
        {live && (
          <span className={styles.live} title="Updates in real time">
            <span className={styles.liveDot} aria-hidden /> Live
          </span>
        )}
      </header>

      {loading ? (
        <div className={styles.body}>
          <Skeleton width="55%" height={hero ? 52 : 34} style={{ margin: '10px 0 12px' }} />
          <Skeleton width="45%" height={22} />
        </div>
      ) : (
        <div className={styles.body}>
          {/* Screen readers get the final value, not every animation frame. */}
          <p className={styles.value} aria-hidden>
            {format(animated)}
          </p>
          <span className="sr-only">{format(value ?? 0)}</span>
          <div className={styles.meta}>
            <span className={`${styles.delta} ${styles[direction]}`}>
              <TrendIcon direction={direction} />
              {change == null ? 'No baseline' : direction === 'flat' ? 'No change' : `${Math.abs(change).toFixed(0)}%`}
            </span>
            <span className={styles.compare}>
              {change == null ? `no data for ${compareLabel}` : `vs ${compareLabel}`}
            </span>
          </div>
          {caption && <p className={styles.caption}>{caption}</p>}
        </div>
      )}
      {!loading && children}
    </article>
  )
}

function TrendIcon({ direction }: { direction: 'up' | 'down' | 'flat' }) {
  const d = direction === 'up' ? 'M4 11l4-5 4 5' : direction === 'down' ? 'M4 5l4 5 4-5' : 'M3 8h10'
  return (
    <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden>
      <path d={d} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
