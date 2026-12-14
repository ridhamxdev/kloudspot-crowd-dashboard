import { describe, expect, it } from 'vitest'
import type { EntryRecord, Site } from '../api/types'
import { buildReplayEvents } from './replay'

const site: Site = { siteId: 's1', name: 'Mall', city: 'X', country: 'Y', timezone: 'UTC', zones: [] }
const rec = (over: Partial<EntryRecord>): EntryRecord => ({
  personId: 'p',
  personName: 'Pat',
  zoneId: 'z',
  zoneName: 'Zone A',
  severity: 'high',
  entryUtc: 0,
  entryLocal: '',
  exitUtc: null,
  exitLocal: null,
  dwellMinutes: null,
  ...over,
})

describe('buildReplayEvents', () => {
  it('emits entry and exit events in the order they happened, all flagged as replay', () => {
    const events = buildReplayEvents(
      [rec({ personId: 'a', entryUtc: 30, exitUtc: 90 }), rec({ personId: 'b', entryUtc: 10, severity: 'weird' })],
      site,
    )
    expect(events.map((e) => [e.ts, e.action])).toEqual([
      [10, 'entry'],
      [30, 'entry'],
      [90, 'exit'],
    ])
    expect(events.every((e) => e.replay && e.siteId === 's1')).toBe(true)
    expect(events[0].severity).toBe('medium') // unknown severities fall back
  })

  it('keeps ids unique and caps to the most recent events', () => {
    const records = Array.from({ length: 10 }, (_, i) => rec({ personId: `p${i}`, entryUtc: i }))
    const events = buildReplayEvents(records, site, 4)
    expect(events.map((e) => e.ts)).toEqual([6, 7, 8, 9])
    expect(new Set(events.map((e) => e.id)).size).toBe(4)
  })
})
