import { HOUR_MS } from '../../lib/time'

/**
 * Chart colours as literal hex: SVG presentation attributes don't reliably
 * resolve CSS variables. Keep in sync with `styles/global.scss`.
 */
export const chartColors = {
  series1: '#00897b', // occupancy, male
  series2: '#d9702f', // female
  grid: '#e2e6e8',
  axisText: '#5b666b',
  live: '#c0322b',
} as const

/** Ticks every `stepHours` across the day, so the axis always spans the full day. */
export function hourTicks(fromUtc: number, toUtc: number, stepHours = 2): number[] {
  const ticks: number[] = []
  for (let t = fromUtc; t <= toUtc; t += stepHours * HOUR_MS) ticks.push(t)
  return ticks
}

/** Shared recessive axis styling (thin, secondary text). */
export const axisProps = {
  stroke: chartColors.grid,
  tick: { fill: chartColors.axisText, fontSize: 12 },
  tickLine: false,
} as const
