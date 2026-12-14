import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { OccupancyBucket } from '../../api/types'
import { formatHour } from '../../lib/time'
import { ChartDataTable, ChartTooltip } from './chartUtils'
import styles from './Charts.module.scss'
import { axisProps, hourTicks, useChartColors } from './theme'

interface OccupancyChartProps {
  buckets: OccupancyBucket[]
  timezone: string
  /** Full selected day, so the x-axis always spans 00:00–24:00. */
  range: { fromUtc: number; toUtc: number }
  /** Position of the "LIVE" marker (now), only when viewing today. */
  liveAt?: number
  /** Busiest hour, marked with a dot. */
  peak?: OccupancyBucket
}

/** Hourly average occupancy across the day, with LIVE and peak markers. */
export function OccupancyChart({ buckets, timezone, range, liveAt, peak }: OccupancyChartProps) {
  const c = useChartColors()
  const axis = axisProps(c)
  return (
    <>
      <div className={styles.chart}>
        <ResponsiveContainer>
          <AreaChart data={buckets} margin={{ top: 24, right: 12, bottom: 4, left: -8 }}>
            <defs>
              <linearGradient id="occupancyFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={c.series1} stopOpacity={0.28} />
                <stop offset="100%" stopColor={c.series1} stopOpacity={0.02} />
              </linearGradient>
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
                const b = payload?.[0]?.payload as OccupancyBucket | undefined
                if (!active || !b) return null
                return (
                  <ChartTooltip
                    utc={b.utc}
                    timezone={timezone}
                    rows={[{ name: 'Occupancy', value: b.avg, color: c.series1 }]}
                  />
                )
              }}
            />
            <Area
              type="monotone"
              dataKey="avg"
              name="Occupancy"
              stroke={c.series1}
              strokeWidth={2}
              fill="url(#occupancyFill)"
              activeDot={{ r: 5, strokeWidth: 2, stroke: c.surface }}
              animationDuration={900}
            />
            {peak && peak.avg > 0 && (
              <ReferenceDot
                x={peak.utc}
                y={peak.avg}
                r={6}
                fill={c.surface}
                stroke={c.series1}
                strokeWidth={2.5}
                label={{ value: 'Peak', position: 'top', fill: c.axisText, fontSize: 11, fontWeight: 600 }}
              />
            )}
            {liveAt && (
              <ReferenceLine
                x={liveAt}
                stroke={c.live}
                strokeDasharray="4 3"
                strokeWidth={1.5}
                label={{ value: 'LIVE', position: 'top', fill: c.live, className: styles.livePill }}
              />
            )}
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <ChartDataTable
        caption="Average occupancy per hour"
        columns={['Hour', 'Occupancy']}
        rows={buckets.map((b) => [formatHour(b.utc, timezone), Math.round(b.avg)])}
      />
    </>
  )
}
