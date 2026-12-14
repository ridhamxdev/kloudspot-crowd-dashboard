import { DemographicsDonut } from '../components/charts/DemographicsDonut'
import { DemographicsTrendChart } from '../components/charts/DemographicsTrendChart'
import { OccupancyChart } from '../components/charts/OccupancyChart'
import { Legend } from '../components/charts/chartUtils'
import { chartColors } from '../components/charts/theme'
import { PageHeader } from '../components/layout/PageHeader'
import { KpiCard } from '../components/overview/KpiCard'
import { Panel } from '../components/ui/Panel'
import { Skeleton } from '../components/ui/Skeleton'
import { SlowNotice } from '../components/ui/SlowNotice'
import { StateMessage } from '../components/ui/StateMessage'
import { useDashboard } from '../dashboard/DashboardContext'
import { useDemographics, useKpis, useLatestActivityDate, useOccupancy } from '../dashboard/useOverview'
import { useLive } from '../live/LiveContext'
import { formatDwellLong, formatInt } from '../lib/format'
import { formatDate } from '../lib/time'
import styles from './OverviewPage.module.scss'

/**
 * Overview: KPIs, occupancy timeline and demographics for the selected site and day.
 * Each section loads, fails and retries on its own.
 */
export function OverviewPage() {
  const { site, date, isToday, range, setDate } = useDashboard()
  const live = useLive()
  const kpis = useKpis(site, date, isToday)
  const occupancy = useOccupancy(site, date, isToday)
  const demographics = useDemographics(site, date, isToday)

  // "Empty" only once both signals agree: no entries and no one present all day.
  const empty = kpis.data?.footfall === 0 && occupancy.data?.buckets.every((b) => !b.avg) === true
  const latest = useLatestActivityDate(site, empty)

  const compareLabel = isToday ? 'yesterday' : 'previous day'
  // Prefer the pushed live value; fall back to the latest hourly average.
  const liveOccupancy = site && isToday ? live.occupancy[site.siteId] : undefined
  const kpiLoading = kpis.loading || !site
  const occLoading = occupancy.loading || !site
  const anyLoading = kpiLoading || occLoading || demographics.loading

  return (
    <>
      <PageHeader title="Overview" />
      <SlowNotice loading={anyLoading} />

      <h3 className={styles.sectionTitle}>Occupancy</h3>
      {kpis.error ? (
        <Panel className={styles.block}>
          <SectionError message={kpis.error} onRetry={kpis.reload} what="the headline numbers" />
        </Panel>
      ) : (
        <div className={styles.kpis}>
          <KpiCard
            index={0}
            label={isToday ? 'Live Occupancy' : 'Closing Occupancy'}
            live={liveOccupancy !== undefined}
            value={liveOccupancy ?? occupancy.data?.last}
            previous={occupancy.data?.lastPrev}
            format={formatInt}
            compareLabel={compareLabel}
            loading={liveOccupancy === undefined && occLoading}
          />
          <KpiCard
            index={1}
            label={isToday ? 'Today’s Footfall' : 'Footfall'}
            value={kpis.data?.footfall}
            previous={kpis.data?.footfallPrev}
            format={formatInt}
            compareLabel={compareLabel}
            loading={kpiLoading}
          />
          <KpiCard
            index={2}
            label="Avg Dwell Time"
            value={kpis.data?.avgDwell}
            previous={kpis.data?.avgDwellPrev}
            format={formatDwellLong}
            compareLabel={compareLabel}
            loading={kpiLoading}
          />
        </div>
      )}

      {empty ? (
        <Panel index={3}>
          <StateMessage
            title={`No activity recorded on ${isToday ? 'today' : formatDate(date)}`}
            action={
              latest.data && latest.data !== date
                ? { label: `Jump to latest data (${formatDate(latest.data)})`, onClick: () => setDate(latest.data!) }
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
            className={styles.block}
            title="Overall Occupancy"
            aside={<Legend items={[{ label: 'Occupancy', color: chartColors.series1 }]} />}
          >
            {occupancy.error ? (
              <SectionError message={occupancy.error} onRetry={occupancy.reload} what="occupancy" />
            ) : occLoading || !occupancy.data || !site ? (
              <Skeleton height={280} />
            ) : (
              <OccupancyChart
                buckets={occupancy.data.buckets}
                timezone={site.timezone}
                range={range}
                liveAt={isToday ? occupancy.data.cutoff : undefined}
              />
            )}
          </Panel>

          <h3 className={styles.sectionTitle}>Demographics</h3>
          {demographics.error ? (
            <Panel>
              <SectionError message={demographics.error} onRetry={demographics.reload} what="demographics" />
            </Panel>
          ) : (
            <div className={styles.demographics}>
              <Panel index={4} title="Chart of Demographics">
                {demographics.loading || !demographics.data ? (
                  <Skeleton height={260} />
                ) : (
                  <DemographicsDonut buckets={demographics.data} />
                )}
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
                {demographics.loading || !demographics.data || !site ? (
                  <Skeleton height={280} />
                ) : (
                  <DemographicsTrendChart buckets={demographics.data} timezone={site.timezone} range={range} />
                )}
              </Panel>
            </div>
          )}
        </>
      )}
    </>
  )
}

function SectionError({ message, onRetry, what }: { message: string; onRetry: () => void; what: string }) {
  return (
    <StateMessage tone="error" title={`Couldn’t load ${what}`} action={{ label: 'Try again', onClick: onRetry }}>
      {message}
    </StateMessage>
  )
}
