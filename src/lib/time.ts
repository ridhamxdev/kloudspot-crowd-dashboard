/**
 * Time helpers. The backend speaks UTC epoch-millis; the UI speaks the *site's*
 * local day. Each site has its own timezone, so the browser's zone is never used
 * for date maths.
 */

export const HOUR_MS = 3_600_000
export const DAY_MS = 24 * HOUR_MS

/** Offset (ms) of `timeZone` from UTC at instant `utc`. Positive east of Greenwich. */
function tzOffset(utc: number, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(utc)
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value)
  const asUtc = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second'))
  return asUtc - Math.floor(utc / 1000) * 1000
}

/** UTC instant of local midnight for `date` ("YYYY-MM-DD") in `timeZone`. */
export function startOfDay(date: string, timeZone: string): number {
  const [y, m, d] = date.split('-').map(Number)
  const naive = Date.UTC(y, m - 1, d)
  // Two passes: the second corrects for a DST change between naive and real midnight.
  const first = naive - tzOffset(naive, timeZone)
  return naive - tzOffset(first, timeZone)
}

/** `[fromUtc, toUtc)` covering the whole local day. */
export function dayRange(date: string, timeZone: string): { fromUtc: number; toUtc: number } {
  const fromUtc = startOfDay(date, timeZone)
  return { fromUtc, toUtc: startOfDay(shiftDate(date, 1), timeZone) }
}

/** Today's date ("YYYY-MM-DD") as seen in `timeZone`. */
export function todayIn(timeZone: string, now = Date.now()): string {
  return dateIn(now, timeZone)
}

/** Local calendar date ("YYYY-MM-DD") of a UTC instant in `timeZone`. */
export function dateIn(utc: number, timeZone: string): string {
  // en-CA formats as YYYY-MM-DD.
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(utc)
}

/** Adds whole days to a "YYYY-MM-DD" string (calendar maths, timezone-free). */
export function shiftDate(date: string, days: number): string {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10)
}

/** "11:05 AM" in the site's zone. */
export function formatClock(utc: number, timeZone: string): string {
  return new Intl.DateTimeFormat('en-US', { timeZone, hour: 'numeric', minute: '2-digit' }).format(utc)
}

/** "14:00" axis label in the site's zone. */
export function formatHour(utc: number, timeZone: string): string {
  return new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit' }).format(utc)
}

/** "30 Oct 2026" for a "YYYY-MM-DD" date. */
export function formatDate(date: string): string {
  const [y, m, d] = date.split('-').map(Number)
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(
    Date.UTC(y, m - 1, d),
  )
}
