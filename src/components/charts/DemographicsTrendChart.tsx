import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { DemographicsBucket } from '../../api/types'
import { formatHour } from '../../lib/time'
import { ChartDataTable, ChartTooltip } from './chartUtils'
import styles from './Charts.module.scss'
import { axisProps, hourTicks, useChartColors } from './theme'

interface Props {
  buckets: DemographicsBucket[]
  timezone: string
  range: { fromUtc: number; toUtc: number }
}

/** Male vs female presence per hour. One shared y-axis (same unit), two lines. */
export function DemographicsTrendChart({ buckets, timezone, range }: Props) {
  const c = useChartColors()
  const axis = axisProps(c)
  const series = [
    { key: 'male', name: 'Male', color: c.series1 },
    { key: 'female', name: 'Female', color: c.series2 },
  ] as const

  return (
    <>
      <div className={styles.chart}>
        <ResponsiveContainer>
          <AreaChart data={buckets} margin={{ top: 8, right: 12, bottom: 4, left: -8 }}>
            <defs>
              {series.map((s) => (
                <linearGradient key={s.key} id={`demo-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={s.color} stopOpacity={0.18} />
                  <stop offset="100%" stopColor={s.color} stopOpacity={0.01} />
                </linearGradient>
              ))}
            </defs>
            <CartesianGrid stroke={c.grid} strokeDasharray="4 4" vertical={false} />
            <XAxis
              {...axis}
              dataKey="utc"
              type="number"
              scale="time"
              domain={[range.fromUtc, range.toUtc]}
              ticks={hourTicks(range.fromUtc, range.toUtc)}
              tickFormatter={(v: number) => formatHour(v, timezone)}
            />
            <YAxis {...axis} axisLine={false} allowDecimals={false} width={48} />
            <Tooltip
              cursor={{ stroke: c.axisText, strokeDasharray: '3 3' }}
              content={({ active, payload }) => {
                const b = payload?.[0]?.payload as DemographicsBucket | undefined
                if (!active || !b) return null
                return (
                  <ChartTooltip
                    utc={b.utc}
                    timezone={timezone}
                    rows={series.map((s) => ({ name: s.name, value: b[s.key], color: s.color }))}
                  />
                )
              }}
            />
            {series.map((s, i) => (
              <Area
                key={s.key}
                type="monotone"
                dataKey={s.key}
                name={s.name}
                stroke={s.color}
                strokeWidth={2}
                fill={`url(#demo-${s.key})`}
                activeDot={{ r: 5, strokeWidth: 2, stroke: c.surface }}
                animationBegin={i * 200}
                animationDuration={900}
              />
            ))}
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <ChartDataTable
        caption="Male and female presence per hour"
        columns={['Hour', 'Male', 'Female']}
        rows={buckets.map((b) => [formatHour(b.utc, timezone), Math.round(b.male), Math.round(b.female)])}
      />
    </>
  )
}
