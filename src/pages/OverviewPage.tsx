import { DemographicsDonut } from '../components/charts/DemographicsDonut'
import { DemographicsTrendChart } from '../components/charts/DemographicsTrendChart'
import { OccupancyChart } from '../components/charts/OccupancyChart'
import { Legend } from '../components/charts/chartUtils'
import { chartColors } from '../components/charts/theme'
import { PageHeader } from '../components/layout/PageHeader'
import { KpiCard } from '../components/overview/KpiCard'
import { Panel } from '../components/ui/Panel'
import { Skeleton } from '../components/ui/Skeleton'
import { StateMessage } from '../components/ui/StateMessage'
import { useDashboard } from '../dashboard/DashboardContext'
import { useLatestActivityDate, useOverview } from '../dashboard/useOverview'
import { useLive } from '../live/LiveContext'
import { formatDwellLong, formatInt } from '../lib/format'
import { formatDate } from '../lib/time'
import styles from './OverviewPage.module.scss'

/** Overview: KPIs, occupancy timeline and demographics for the selected site and day. */
export function OverviewPage() {
  const { site, date, isToday, range, setDate } = useDashboard()
  const live = useLive()
  const { data, loading, error, reload } = useOverview(site, date, isToday)
  const latest = useLatestActivityDate(site, !!data?.empty)

  const busy = loading || !site
  const compareLabel = isToday ? 'yesterday' : 'previous day'
  // Prefer the pushed live value; fall back to the latest hourly average.
  const liveOccupancy = site && isToday ? live.occupancy[site.siteId] : undefined
  const occupancyNow = liveOccupancy ?? data?.lastOccupancy

  return (
    <>
      <PageHeader title="Overview" />

      {error ? (
        <Panel>
          <StateMessage
            tone="error"
            title="Couldn’t load the overview"
            action={{ label: 'Try again', onClick: reload }}
          >
            {error}
          </StateMessage>
        </Panel>
      ) : (
        <>
          <h3 className={styles.sectionTitle}>Occupancy</h3>
          <div className={styles.kpis}>
            <KpiCard
              index={0}
              label={isToday ? 'Live Occupancy' : 'Closing Occupancy'}
              live={isToday && liveOccupancy !== undefined}
              value={occupancyNow}
              previous={data?.lastOccupancyPrev}
              format={formatInt}
              compareLabel={compareLabel}
              loading={busy}
            />
            <KpiCard
              index={1}
              label={isToday ? 'Today’s Footfall' : 'Footfall'}
              value={data?.footfall}
              previous={data?.footfallPrev}
              format={formatInt}
              compareLabel={compareLabel}
              loading={busy}
            />
            <KpiCard
              index={2}
              label="Avg Dwell Time"
              value={data?.avgDwell}
              previous={data?.avgDwellPrev}
              format={formatDwellLong}
              compareLabel={compareLabel}
              loading={busy}
            />
          </div>

          {data?.empty && !busy ? (
            <Panel index={3}>
              <StateMessage
                title={`No activity recorded on ${isToday ? 'today' : formatDate(date)}`}
                action={
                  latest.data && latest.data !== date
                    ? {
                        label: `Jump to latest data (${formatDate(latest.data)})`,
                        onClick: () => setDate(latest.data!),
                      }
                    : undefined
                }
              >
                {latest.loading
                  ? 'Looking for the most recent day with data…'
                  : 'The live simulator may be paused. Pick another date, or wait for new events to arrive.'}
              </StateMessage>
            </Panel>
          ) : (
            <>
              <Panel
                index={3}
                className={styles.occupancyPanel}
                title="Overall Occupancy"
                aside={<Legend items={[{ label: 'Occupancy', color: chartColors.series1 }]} />}
              >
                {busy || !data ? (
                  <Skeleton height={280} />
                ) : (
                  <OccupancyChart
                    buckets={data.occupancy}
                    timezone={site.timezone}
                    range={range}
                    liveAt={isToday ? data.cutoff : undefined}
                  />
                )}
              </Panel>

              <h3 className={styles.sectionTitle}>Demographics</h3>
              <div className={styles.demographics}>
                <Panel index={4} title="Chart of Demographics">
                  {busy || !data ? <Skeleton height={260} /> : <DemographicsDonut buckets={data.demographics} />}
                </Panel>
                <Panel
                  index={5}
                  title="Demographics Analysis"
                  aside={
                    <Legend
                      items={[
                        { label: 'Male', color: chartColors.series1 },
                        { label: 'Female', color: chartColors.series2 },
                      ]}
                    />
                  }
                >
                  {busy || !data ? (
                    <Skeleton height={280} />
                  ) : (
                    <DemographicsTrendChart buckets={data.demographics} timezone={site.timezone} range={range} />
                  )}
                </Panel>
              </div>
            </>
          )}
        </>
      )}
    </>
  )
}
