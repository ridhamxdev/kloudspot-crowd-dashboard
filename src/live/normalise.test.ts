import { describe, expect, it } from 'vitest'
import { normaliseAlert, normaliseOccupancy } from './normalise'

describe('normaliseAlert', () => {
  it('maps the documented alert payload', () => {
    const alert = normaliseAlert({
      ts: 1,
      eventId: 'e1',
      direction: 'zone-exit',
      personName: 'Ahmad',
      severity: 'HIGH',
      zoneName: 'Zone A',
      siteId: 's1',
      siteName: 'Mall',
    })
    expect(alert).toEqual({
      id: 'e1',
      ts: 1,
      siteId: 's1',
      siteName: 'Mall',
      zoneName: 'Zone A',
      personName: 'Ahmad',
      action: 'exit',
      severity: 'high',
    })
  })

  it('tolerates alternative field names and unknown severities', () => {
    const alert = normaliseAlert({ siteId: 's1', action: 'entry', severity: 'weird', zone: 'Z' })
    expect(alert).toMatchObject({ action: 'entry', severity: 'medium', zoneName: 'Z' })
  })

  it('rejects payloads that cannot be attributed to a site', () => {
    expect(normaliseAlert({ direction: 'entry' })).toBeNull()
    expect(normaliseAlert('nope')).toBeNull()
    expect(normaliseAlert(null)).toBeNull()
  })
})

describe('normaliseOccupancy', () => {
  it('reads siteOccupancy', () => {
    expect(normaliseOccupancy({ siteId: 's1', siteOccupancy: 42, ts: 5 })).toEqual({
      siteId: 's1',
      siteOccupancy: 42,
      ts: 5,
    })
  })

  it('rejects payloads without a numeric count', () => {
    expect(normaliseOccupancy({ siteId: 's1', siteOccupancy: '42' })).toBeNull()
  })
})
