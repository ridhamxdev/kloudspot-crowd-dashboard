import type { CSSProperties } from 'react'
import type { EntryRecord } from '../../api/types'
import { formatDwellShort, initials } from '../../lib/format'
import { formatClock } from '../../lib/time'
import styles from './EntriesTable.module.scss'

const AVATAR_HUES = [174, 22, 200, 280, 140, 340]

/** Stable avatar tint per person so the same visitor always looks the same. */
function hueFor(id: string) {
  let h = 0
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) | 0
  return AVATAR_HUES[Math.abs(h) % AVATAR_HUES.length]
}

function genderLabel(g: EntryRecord['gender']) {
  if (!g) return '—'
  return g.charAt(0).toUpperCase() + g.slice(1).toLowerCase()
}

/** Visit-level records: one row per entry, with exit and dwell once the visitor leaves. */
export function EntriesTable({ records, timezone }: { records: EntryRecord[]; timezone: string }) {
  return (
    <div className={styles.scroll}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col">Name</th>
            <th scope="col">Sex</th>
            <th scope="col">Entry</th>
            <th scope="col">Exit</th>
            <th scope="col">Dwell Time</th>
          </tr>
        </thead>
        <tbody>
          {records.map((r, i) => (
            <tr key={`${r.personId}-${r.entryUtc}`} style={{ '--i': i } as CSSProperties}>
              <td>
                <span className={styles.person}>
                  <span className={styles.avatar} style={{ '--h': hueFor(r.personId) } as CSSProperties} aria-hidden>
                    {initials(r.personName)}
                  </span>
                  <span>
                    {r.personName}
                    <span className={styles.zone}>{r.zoneName}</span>
                  </span>
                </span>
              </td>
              <td>{genderLabel(r.gender)}</td>
              <td>{formatClock(r.entryUtc, timezone)}</td>
              <td>{r.exitUtc ? formatClock(r.exitUtc, timezone) : <span className={styles.inside}>Inside</span>}</td>
              <td className={styles.num}>{formatDwellShort(r.dwellMinutes)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
