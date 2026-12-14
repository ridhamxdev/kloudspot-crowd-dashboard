import { formatHour } from '../../lib/time'
import styles from './Charts.module.scss'

interface TooltipRow {
  name: string
  value: number
  color: string
}

/** Tooltip body: time on top, one row per series. Values use text colour; the swatch carries identity. */
export function ChartTooltip({ utc, rows, timezone }: { utc: number; rows: TooltipRow[]; timezone: string }) {
  return (
    <div className={styles.tooltip}>
      <p className={styles.tooltipTime}>{formatHour(utc, timezone)}</p>
      {rows.map((r) => (
        <p key={r.name} className={styles.tooltipRow}>
          <span className={styles.swatch} style={{ background: r.color }} />
          {r.name}
          <strong>{Math.round(r.value).toLocaleString()}</strong>
        </p>
      ))}
    </div>
  )
}

/** Visually hidden table so screen-reader users get the same data as the chart. */
export function ChartDataTable({
  caption,
  columns,
  rows,
}: {
  caption: string
  columns: string[]
  rows: (string | number)[][]
}) {
  return (
    <table className="sr-only">
      <caption>{caption}</caption>
      <thead>
        <tr>
          {columns.map((c) => (
            <th key={c} scope="col">
              {c}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i}>
            {r.map((cell, j) => (
              <td key={j}>{cell}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export function Legend({ items }: { items: { label: string; color: string }[] }) {
  return (
    <ul className={styles.legend}>
      {items.map((i) => (
        <li key={i.label}>
          <span className={styles.swatch} style={{ background: i.color }} />
          {i.label}
        </li>
      ))}
    </ul>
  )
}
