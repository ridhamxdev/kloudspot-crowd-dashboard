import { Cell, Pie, PieChart, ResponsiveContainer } from 'recharts'
import type { DemographicsBucket } from '../../api/types'
import styles from './Charts.module.scss'
import { chartColors } from './theme'

/**
 * Male/female share for the day. Shares come from the summed hourly presence,
 * so a busy hour weighs more than a quiet one.
 */
export function DemographicsDonut({ buckets }: { buckets: DemographicsBucket[] }) {
  const male = buckets.reduce((sum, b) => sum + b.male, 0)
  const female = buckets.reduce((sum, b) => sum + b.female, 0)
  const total = male + female
  const pct = (n: number) => (total ? Math.round((n / total) * 100) : 0)
  const malePct = pct(male)
  const slices = [
    { name: 'Male', value: male, color: chartColors.series1, pct: malePct },
    // Derived so the two labels always add up to 100%.
    { name: 'Female', value: female, color: chartColors.series2, pct: total ? 100 - malePct : 0 },
  ]

  return (
    <div className={styles.donutWrap}>
      <div className={styles.donut} role="img" aria-label={`Males ${slices[0].pct}%, females ${slices[1].pct}%`}>
        <ResponsiveContainer>
          <PieChart>
            <Pie
              data={total ? slices : [{ name: 'None', value: 1, color: chartColors.grid, pct: 0 }]}
              dataKey="value"
              innerRadius="68%"
              outerRadius="100%"
              paddingAngle={total ? 2 : 0}
              startAngle={90}
              endAngle={-270}
              stroke="#fff"
              strokeWidth={2}
              animationDuration={900}
            >
              {(total ? slices : [{ color: chartColors.grid }]).map((s, i) => (
                <Cell key={i} fill={s.color} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className={styles.donutCenter}>
          <span>Total Crowd</span>
          <strong>{total ? '100%' : '—'}</strong>
        </div>
      </div>
      <ul className={styles.split}>
        {slices.map((s) => (
          <li key={s.name}>
            <span className={styles.swatch} style={{ background: s.color }} />
            <strong>{s.pct}%</strong> {s.name === 'Male' ? 'Males' : 'Females'}
          </li>
        ))}
      </ul>
    </div>
  )
}
