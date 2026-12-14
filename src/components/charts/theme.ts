import { useTheme } from '../../hooks/useTheme'
import type { Theme } from '../../lib/theme'
import { HOUR_MS } from '../../lib/time'

/*
 * Chart colours as literal hex: SVG presentation attributes don't reliably
 * resolve CSS variables. One palette per theme; each series pair passed the
 * dataviz validator (lightness band, chroma, colour-blind separation, ≥3:1
 * contrast) against that theme's card surface.
 */
const PALETTES = {
  light: {
    series1: '#00897b',
    series2: '#d9702f',
    grid: '#e3e8ec',
    axisText: '#56636d',
    live: '#c0322b',
    surface: '#ffffff',
  },
  dark: {
    series1: '#2bb3a3',
    series2: '#e8793a',
    grid: '#233237',
    axisText: '#a2b1b6',
    live: '#f16a60',
    surface: '#121b1f',
  },
} as const

export type ChartPalette = (typeof PALETTES)[Theme]

/** Palette for the current theme (re-renders charts when the theme flips). */
export function useChartColors(): ChartPalette {
  return PALETTES[useTheme()]
}

/** Shared recessive axis styling (thin, secondary text). */
export function axisProps(c: ChartPalette) {
  return {
    stroke: c.grid,
    tick: { fill: c.axisText, fontSize: 12 },
    tickLine: false,
  } as const
}

/** Ticks every `stepHours` across the day, so the axis always spans the full day. */
export function hourTicks(fromUtc: number, toUtc: number, stepHours = 2): number[] {
  const ticks: number[] = []
  for (let t = fromUtc; t <= toUtc; t += stepHours * HOUR_MS) ticks.push(t)
  return ticks
}
