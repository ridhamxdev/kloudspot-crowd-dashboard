import type { EntryRecord, LiveAlert, Severity, Site } from '../api/types'

/**
 * Event replay: turns real entry/exit records into the same `LiveAlert`s the
 * socket would push, so the alerts UI can be demonstrated while the backend's
 * simulator is idle. Every replayed alert is flagged `replay: true`, and the UI
 * labels it as such; nothing is presented as live.
 */

export const REPLAY_MAX_EVENTS = 60

const toSeverity = (s: string): Severity => (s === 'high' || s === 'low' ? s : 'medium')

/** Entry and exit events from `records`, oldest first (the order they happened), capped. */
export function buildReplayEvents(records: EntryRecord[], site: Site, max = REPLAY_MAX_EVENTS): LiveAlert[] {
  const events: LiveAlert[] = []
  for (const r of records) {
    const base = {
      siteId: site.siteId,
      siteName: site.name,
      zoneName: r.zoneName,
      personName: r.personName,
      severity: toSeverity(r.severity),
      replay: true,
    }
    events.push({ ...base, id: `replay-${r.personId}-entry-${r.entryUtc}`, ts: r.entryUtc, action: 'entry' })
    if (r.exitUtc) events.push({ ...base, id: `replay-${r.personId}-exit-${r.exitUtc}`, ts: r.exitUtc, action: 'exit' })
  }
  return events.sort((a, b) => a.ts - b.ts).slice(-max)
}
