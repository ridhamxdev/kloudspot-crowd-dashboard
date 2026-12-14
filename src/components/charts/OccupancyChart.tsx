import { Area, AreaChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { OccupancyBucket } from '../../api/types'
import { formatHour } from '../../lib/time'
import { ChartDataTable, ChartTooltip } from './chartUtils'
import styles from './Charts.module.scss'
import { axisProps, chartColors, hourTicks } from './theme'

interface OccupancyChartProps {
  buckets: OccupancyBucket[]
  timezone: string
  /** Full selected day, so the x-axis always spans 00:00–24:00. */
  range: { fromUtc: number; toUtc: number }
  /** Position of the "LIVE" marker (now), only when viewing today. */
  liveAt?: number
}

/** Hourly average occupancy across the day, with a LIVE marker at the current time. */
export function OccupancyChart({ buckets, timezone, range, liveAt }: OccupancyChartProps) {
  return (
    <>
      <div className={styles.chart}>
        <ResponsiveContainer>
          <AreaChart data={buckets} margin={{ top: 24, right: 12, bottom: 4, left: -8 }}>
            <defs>
              <linearGradient id="occupancyFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={chartColors.series1} stopOpacity={0.22} />
                <stop offset="100%" stopColor={chartColors.series1} stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke={chartColors.grid} strokeDasharray="4 4" />
            <XAxis
              {...axisProps}
              dataKey="utc"
              type="number"
              scale="time"
              domain={[range.fromUtc, range.toUtc]}
              ticks={hourTicks(range.fromUtc, range.toUtc)}
              tickFormatter={(v: number) => formatHour(v, timezone)}
            />
            <YAxis {...axisProps} axisLine={false} allowDecimals={false} width={48} />
            <Tooltip
              cursor={{ stroke: chartColors.axisText, strokeDasharray: '3 3' }}
              content={({ active, payload }) => {
                const b = payload?.[0]?.payload as OccupancyBucket | undefined
                if (!active || !b) return null
                return (
                  <ChartTooltip
                    utc={b.utc}
                    timezone={timezone}
                    rows={[{ name: 'Occupancy', value: b.avg, color: chartColors.series1 }]}
                  />
                )
              }}
            />
            <Area
              type="monotone"
              dataKey="avg"
              name="Occupancy"
              stroke={chartColors.series1}
              strokeWidth={2}
              fill="url(#occupancyFill)"
              activeDot={{ r: 5, strokeWidth: 2, stroke: '#fff' }}
              animationDuration={900}
            />
            {liveAt && (
              <ReferenceLine
                x={liveAt}
                stroke={chartColors.live}
                strokeDasharray="4 3"
                strokeWidth={1.5}
                label={{ value: 'LIVE', position: 'top', fill: chartColors.live, className: styles.livePill }}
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
