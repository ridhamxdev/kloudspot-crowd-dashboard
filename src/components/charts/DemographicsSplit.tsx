import type { CSSProperties } from 'react'
import type { DemographicsBucket } from '../../api/types'
import { useCountUp } from '../../hooks/useCountUp'
import styles from './DemographicsSplit.module.scss'
import { useChartColors } from './theme'

const FIGURES = 20 // each figure ≈ 5% of the crowd

/**
 * Male/female share as a unit chart: 20 figures, each ~5% of the crowd.
 * Shares come from summed hourly presence, so busy hours weigh more.
 */
export function DemographicsSplit({ buckets }: { buckets: DemographicsBucket[] }) {
  const c = useChartColors()
  const male = buckets.reduce((sum, b) => sum + b.male, 0)
  const female = buckets.reduce((sum, b) => sum + b.female, 0)
  const total = male + female
  const malePct = total ? Math.round((male / total) * 100) : 0
  const femalePct = total ? 100 - malePct : 0 // derived so the two always add to 100
  const maleFigures = Math.round((malePct / 100) * FIGURES)
  const hours = buckets.filter((b) => b.male || b.female).length || 1

  return (
    <div className={styles.wrap}>
      <div
        className={styles.figures}
        role="img"
        aria-label={total ? `${malePct}% male, ${femalePct}% female` : 'No demographic data'}
      >
        {Array.from({ length: FIGURES }, (_, i) => (
          <Person
            key={i}
            color={!total ? c.grid : i < maleFigures ? c.series1 : c.series2}
            style={{ '--i': i } as CSSProperties}
          />
        ))}
      </div>

      <div className={styles.stats}>
        <Stat label="Male" pct={malePct} avg={male / hours} color={c.series1} />
        <Stat label="Female" pct={femalePct} avg={female / hours} color={c.series2} />
      </div>
      <p className={styles.note}>Each figure ≈ 5% of visitors · avg. present per hour</p>
    </div>
  )
}

function Stat({ label, pct, avg, color }: { label: string; pct: number; avg: number; color: string }) {
  const shown = useCountUp(pct)
  return (
    <div className={styles.stat}>
      <span className={styles.statLabel}>
        <span className={styles.swatch} style={{ background: color }} />
        {label}
      </span>
      <strong className={styles.pct}>{Math.round(shown)}%</strong>
      <span className={styles.avg}>~{Math.round(avg)} people</span>
    </div>
  )
}

function Person({ color, style }: { color: string; style: CSSProperties }) {
  return (
    <svg className={styles.person} viewBox="0 0 16 28" style={style} aria-hidden>
      <circle cx="8" cy="5" r="4" fill={color} />
      <path d="M3 11.5a3 3 0 0 1 3-3h4a3 3 0 0 1 3 3V19h-2.2v8H5.2v-8H3z" fill={color} />
    </svg>
  )
}
