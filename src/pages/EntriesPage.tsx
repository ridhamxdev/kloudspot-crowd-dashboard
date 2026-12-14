import { useState } from 'react'
import { getEntries } from '../api/endpoints'
import type { Site } from '../api/types'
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
import { formatDate } from '../lib/time'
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
      <p className={styles.summary}>
        {formatInt(data.totalRecords)} visits · page {formatInt(page)} of {formatInt(data.totalPages)}
      </p>
      {/* Previous page stays visible (dimmed) while the next one loads: no layout jump. */}
      <div className={loading ? styles.loading : undefined}>
        <EntriesTable key={data.pageNumber} records={data.records} timezone={site.timezone} />
      </div>
      <Pagination page={page} totalPages={data.totalPages} onChange={setPage} disabled={loading} />
    </section>
  )
}
