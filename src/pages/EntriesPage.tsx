import { useState } from 'react'
import { getEntries } from '../api/endpoints'
import type { EntryRecord, Site } from '../api/types'
import { EntriesTable } from '../components/entries/EntriesTable'
import { Pagination } from '../components/entries/Pagination'
import { PageHeader } from '../components/layout/PageHeader'
import { Panel } from '../components/ui/Panel'
import { Skeleton } from '../components/ui/Skeleton'
import { SlowNotice } from '../components/ui/SlowNotice'
import { StateMessage } from '../components/ui/StateMessage'
import { useDashboard } from '../dashboard/DashboardContext'
import { useLatestActivityDate } from '../dashboard/useOverview'
import { useAsync } from '../hooks/useAsync'
import { formatInt } from '../lib/format'
import { downloadCsv, toCsv } from '../lib/csv'
import { dateIn, formatClock, formatDate } from '../lib/time'
import styles from './EntriesPage.module.scss'

const PAGE_SIZE = 10

/** Crowd Entries: paginated entry/exit records for the selected site and day. */
export function EntriesPage() {
  const { site, date, range } = useDashboard()
  return (
    <>
      <PageHeader title="Crowd Entries" />
      {/* Re-keyed so changing site or date starts again at page 1. */}
      {site ? (
        <EntriesView key={`${site.siteId}|${date}`} site={site} date={date} range={range} />
      ) : (
        <Skeleton height={480} />
      )}
    </>
  )
}

function EntriesView({ site, date, range }: { site: Site; date: string; range: { fromUtc: number; toUtc: number } }) {
  const { setDate } = useDashboard()
  const [page, setPage] = useState(1)
  const { data, loading, error, reload } = useAsync(
    () => getEntries({ siteId: site.siteId, ...range, pageNumber: page, pageSize: PAGE_SIZE }),
    [site.siteId, range.fromUtc, range.toUtc, page],
  )
  const empty = data?.records.length === 0
  const latest = useLatestActivityDate(site, empty)

  if (error)
    return (
      <Panel>
        <StateMessage tone="error" title="Couldn’t load entries" action={{ label: 'Try again', onClick: reload }}>
          {error}
        </StateMessage>
      </Panel>
    )

  if (!data)
    return (
      <>
        <SlowNotice loading={loading} />
        <Skeleton height={480} />
      </>
    )

  if (empty)
    return (
      <Panel>
        <StateMessage
          title={`No entries on ${formatDate(date)}`}
          action={
            latest.data && latest.data !== date
              ? { label: `Jump to latest data (${formatDate(latest.data)})`, onClick: () => setDate(latest.data!) }
              : undefined
          }
        >
          Visitors appear here as they enter and leave {site.name}. Try another date.
        </StateMessage>
      </Panel>
    )

  return (
    <section className={`${styles.wrap} stagger`} aria-busy={loading}>
      <SlowNotice loading={loading} />
      <div className={styles.toolbar}>
        <p className={styles.summary}>
          {formatInt(data.totalRecords)} visits · page {formatInt(page)} of {formatInt(data.totalPages)}
        </p>
        <button
          type="button"
          className={styles.export}
          onClick={() => exportPage(data.records, site, date, data.pageNumber)}
          title="Download the rows on this page as CSV"
        >
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden>
            <path
              d="M12 4v11m0 0-4-4m4 4 4-4M5 19h14"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          Export page (CSV)
        </button>
      </div>
      {/* Previous page stays visible (dimmed) while the next one loads: no layout jump. */}
      <div className={loading ? styles.loading : undefined}>
        <EntriesTable key={data.pageNumber} records={data.records} timezone={site.timezone} />
      </div>
      <Pagination page={page} totalPages={data.totalPages} onChange={setPage} disabled={loading} />
    </section>
  )
}

/** Downloads the current page of entries as CSV, with times in the site's timezone. */
function exportPage(records: EntryRecord[], site: Site, date: string, page: number) {
  const time = (utc: number | null) => (utc ? `${dateIn(utc, site.timezone)} ${formatClock(utc, site.timezone)}` : '')
  const csv = toCsv(
    ['Name', 'Sex', 'Zone', 'Severity', 'Entry', 'Exit', 'Dwell (min)'],
    records.map((r) => [
      r.personName,
      r.gender ?? '',
      r.zoneName,
      r.severity,
      time(r.entryUtc),
      time(r.exitUtc),
      r.dwellMinutes == null ? '' : Math.round(r.dwellMinutes),
    ]),
  )
  const slug = site.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')
  downloadCsv(`entries-${slug}-${date}-page${page}.csv`, csv)
}
