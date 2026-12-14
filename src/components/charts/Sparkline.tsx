import { useId } from 'react'
import styles from './Charts.module.scss'
import { useChartColors } from './theme'

/**
 * Tiny trend line for KPI cards: plain SVG (no axes, no library), drawn in
 * with a left-to-right reveal. Decorative; the card states the numbers.
 */
export function Sparkline({ values, height = 56 }: { values: number[]; height?: number }) {
  const c = useChartColors()
  const id = `spark${useId().replace(/[^a-zA-Z0-9]/g, '')}` // safe inside url(#…)
  if (values.length < 2) return null

  const w = 300
  const max = Math.max(...values) || 1
  // Pad the floor below the minimum so small wobbles don't read as big swings.
  const min = Math.max(0, Math.min(...values) - (max - Math.min(...values)) * 1.5)
  const span = max - min || 1
  const pts = values.map((v, i) => [(i / (values.length - 1)) * w, height - 4 - ((v - min) / span) * (height - 10)])
  const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ')

  return (
    <svg className={styles.sparkline} viewBox={`0 0 ${w} ${height}`} preserveAspectRatio="none" aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={c.series1} stopOpacity={0.25} />
          <stop offset="100%" stopColor={c.series1} stopOpacity={0} />
        </linearGradient>
      </defs>
      <path d={`${line} L${w},${height} L0,${height} Z`} fill={`url(#${id})`} />
      <path d={line} fill="none" stroke={c.series1} strokeWidth="2" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}
