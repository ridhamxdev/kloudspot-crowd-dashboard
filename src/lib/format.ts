/** Number and duration formatting for KPI cards and tables. */

const intFmt = new Intl.NumberFormat('en-US')

export function formatInt(n: number): string {
  return intFmt.format(Math.round(n))
}

/** KPI style: 8.5 → "08min 30sec" (matches the design). */
export function formatDwellLong(minutes: number): string {
  const totalSec = Math.max(0, Math.round(minutes * 60))
  const m = Math.floor(totalSec / 60)
  const s = totalSec % 60
  return `${String(m).padStart(2, '0')}min ${String(s).padStart(2, '0')}sec`
}

/** Table style: 80.4 → "01:20" (hh:mm). `null` (still inside) → "--". */
export function formatDwellShort(minutes: number | null): string {
  if (minutes == null) return '--'
  const total = Math.round(minutes)
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}

/**
 * Percent change from `previous` to `current`. Returns `null` when there is no
 * baseline (previous is 0), which the UI shows as "no data" rather than ∞%.
 */
export function percentChange(current: number, previous: number): number | null {
  if (!previous) return null
  return ((current - previous) / previous) * 100
}

/** Two-letter avatar initials: "Alice Johnson" → "AJ". */
export function initials(name: string): string {
  // Ignore titles and suffixes ("Dr.", "Jr.", "DVM") so initials reflect the actual name.
  const words = name
    .split(/\s+/)
    .filter((w) => w && !/^(dr|mr|mrs|ms|miss|prof|jr|sr|ii|iii|iv|v|md|dds|dvm|phd)\.?$/i.test(w))
  const first = words[0]?.[0] ?? '?'
  const last = words.length > 1 ? words[words.length - 1][0] : ''
  return (first + last).toUpperCase()
}

/**
 * Page buttons with ellipses, e.g. current 1 of 5 → [1, 2, 3, '…', 5].
 * Always shows first, last, and the current page's neighbours.
 */
export function pageItems(current: number, total: number): (number | '…')[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)
  const pages = new Set([1, total, current - 1, current, current + 1])
  if (current <= 3) [2, 3, 4].forEach((p) => pages.add(p))
  if (current >= total - 2) [total - 3, total - 2, total - 1].forEach((p) => pages.add(p))
  const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b)
  const out: (number | '…')[] = []
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push('…')
    out.push(p)
  })
  return out
}
