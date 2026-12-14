import { describe, expect, it } from 'vitest'
import { dayRange, dateIn, shiftDate, startOfDay, todayIn, formatHour } from './time'

describe('startOfDay / dayRange', () => {
  it('uses the site timezone, not the browser timezone', () => {
    // Midnight 30 Oct 2026 in Kolkata (UTC+5:30) is 18:30 UTC on 29 Oct.
    expect(startOfDay('2026-10-30', 'Asia/Kolkata')).toBe(Date.UTC(2026, 9, 29, 18, 30))
    // Dubai is UTC+4.
    expect(startOfDay('2026-10-30', 'Asia/Dubai')).toBe(Date.UTC(2026, 9, 29, 20, 0))
  })

  it('covers exactly 24h on a normal day', () => {
    const { fromUtc, toUtc } = dayRange('2026-10-30', 'Asia/Kolkata')
    expect(toUtc - fromUtc).toBe(24 * 3_600_000)
  })

  it('handles DST transitions (Los Angeles, 1 Nov 2026 is 25h long)', () => {
    const { fromUtc, toUtc } = dayRange('2026-11-01', 'America/Los_Angeles')
    expect(fromUtc).toBe(Date.UTC(2026, 10, 1, 7, 0)) // PDT, UTC-7
    expect(toUtc - fromUtc).toBe(25 * 3_600_000)
  })
})

describe('calendar helpers', () => {
  it('dateIn / todayIn read the date in the given zone', () => {
    const utc = Date.UTC(2026, 9, 29, 19, 0) // 00:30 on 30 Oct in Kolkata
    expect(dateIn(utc, 'Asia/Kolkata')).toBe('2026-10-30')
    expect(todayIn('America/Los_Angeles', utc)).toBe('2026-10-29')
  })

  it('shiftDate crosses month and year boundaries', () => {
    expect(shiftDate('2026-10-31', 1)).toBe('2026-11-01')
    expect(shiftDate('2026-01-01', -1)).toBe('2025-12-31')
  })

  it('formatHour renders site-local 24h labels', () => {
    expect(formatHour(Date.UTC(2026, 9, 30, 8, 30), 'Asia/Kolkata')).toBe('14:00')
  })
})
