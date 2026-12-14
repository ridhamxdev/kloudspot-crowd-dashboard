import type { LiveAlert, LiveOccupancy, Severity } from '../api/types'

/*
 * Socket payloads are not documented in Swagger and the simulator was idle when
 * this was built, so these readers accept the field names seen in practice and
 * drop anything unusable instead of crashing the UI.
 *
 * Expected shapes:
 *   alert          { ts, eventId, direction: 'entry'|'exit'|'zone-entry'|'zone-exit',
 *                    personName, severity, zoneName, zoneId, siteName, siteId }
 *   live_occupancy { ts, siteId, siteOccupancy, zoneId, zoneOccupancy }
 */

type Raw = Record<string, unknown>

const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v : undefined)
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : undefined)

function toSeverity(v: unknown): Severity {
  const s = String(v ?? '').toLowerCase()
  return s === 'high' || s === 'low' ? s : 'medium'
}

let fallbackId = 0

export function normaliseAlert(payload: unknown): LiveAlert | null {
  if (!payload || typeof payload !== 'object') return null
  const raw = payload as Raw
  const siteId = str(raw.siteId)
  if (!siteId) return null
  const direction = String(raw.direction ?? raw.action ?? raw.eventType ?? raw.type ?? '').toLowerCase()
  const ts = num(raw.ts) ?? num(raw.timestamp) ?? Date.now()
  return {
    id: str(raw.eventId) ?? str(raw.id) ?? `alert-${ts}-${++fallbackId}`,
    ts,
    siteId,
    siteName: str(raw.siteName),
    zoneName: str(raw.zoneName) ?? str(raw.zone) ?? 'Unknown zone',
    personName: str(raw.personName),
    action: direction.includes('exit') ? 'exit' : 'entry',
    severity: toSeverity(raw.severity),
  }
}

export function normaliseOccupancy(payload: unknown): LiveOccupancy | null {
  if (!payload || typeof payload !== 'object') return null
  const raw = payload as Raw
  const siteId = str(raw.siteId)
  const siteOccupancy = num(raw.siteOccupancy) ?? num(raw.occupancy) ?? num(raw.count)
  if (!siteId || siteOccupancy === undefined) return null
  return { siteId, siteOccupancy, ts: num(raw.ts) ?? Date.now() }
}
