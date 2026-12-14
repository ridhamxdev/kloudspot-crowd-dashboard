import { describe, expect, it } from 'vitest'
import { formatDwellLong, formatDwellShort, initials, pageItems, percentChange } from './format'

describe('dwell formatting', () => {
  it('formats KPI dwell as "MMmin SSsec"', () => {
    expect(formatDwellLong(8.5)).toBe('08min 30sec')
    expect(formatDwellLong(22.24)).toBe('22min 14sec')
    expect(formatDwellLong(0)).toBe('00min 00sec')
  })

  it('formats table dwell as hh:mm, and "--" while still inside', () => {
    expect(formatDwellShort(20)).toBe('00:20')
    expect(formatDwellShort(80.4)).toBe('01:20')
    expect(formatDwellShort(null)).toBe('--')
  })
})

describe('percentChange', () => {
  it('computes signed change', () => {
    expect(percentChange(110, 100)).toBeCloseTo(10)
    expect(percentChange(90, 100)).toBeCloseTo(-10)
  })

  it('returns null with no baseline instead of Infinity', () => {
    expect(percentChange(5, 0)).toBeNull()
  })
})

describe('initials', () => {
  it('takes first and last word, ignoring suffixes', () => {
    expect(initials('Alice Johnson')).toBe('AJ')
    expect(initials('Dawn Schneider Jr.')).toBe('DS')
    expect(initials('Cher')).toBe('C')
    expect(initials('Dr. Rafael Bradtke')).toBe('RB')
    expect(initials("Christie O'Hara DVM")).toBe('CO')
    expect(initials('Krista Beier V')).toBe('KB')
  })
})

describe('pageItems', () => {
  it('lists every page when there are few', () => {
    expect(pageItems(1, 5)).toEqual([1, 2, 3, 4, 5])
  })

  it('collapses long ranges with ellipses around the current page', () => {
    expect(pageItems(1, 500)).toEqual([1, 2, 3, 4, '…', 500])
    expect(pageItems(250, 500)).toEqual([1, '…', 249, 250, 251, '…', 500])
    expect(pageItems(500, 500)).toEqual([1, '…', 497, 498, 499, 500])
  })
})
