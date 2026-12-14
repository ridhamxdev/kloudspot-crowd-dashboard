import { DemographicsSplit } from '../components/charts/DemographicsSplit'
import { DemographicsTrendChart } from '../components/charts/DemographicsTrendChart'
import { OccupancyChart } from '../components/charts/OccupancyChart'
import { Sparkline } from '../components/charts/Sparkline'
import { Legend } from '../components/charts/chartUtils'
import { useChartColors } from '../components/charts/theme'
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
import { HOUR_MS, formatDate, formatHour } from '../lib/time'
import styles from './OverviewPage.module.scss'

/**
 * Overview: a bento grid of KPIs (hero live-occupancy card with a trend
 * sparkline), the occupancy timeline with peak and LIVE markers, and the
 * demographics split + trend. Each section loads, fails and retries on its own.
 */
export function OverviewPage() {
  const { site, date, isToday, range, setDate } = useDashboard()
  const live = useLive()
  const c = useChartColors()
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

  const buckets = occupancy.data?.buckets ?? []
  const peak = buckets.reduce<(typeof buckets)[number] | undefined>(
    (best, b) => (!best || b.avg > best.avg ? b : best),
    undefined,
  )
  const tz = site?.timezone ?? 'UTC'
  const hoursCovered = occupancy.data ? Math.max(1, (occupancy.data.cutoff - range.fromUtc) / HOUR_MS) : 1

  return (
    <>
      <PageHeader title="Overview" />
      <SlowNotice loading={anyLoading} />

      {kpis.error ? (
        <Panel className={styles.block}>
          <SectionError message={kpis.error} onRetry={kpis.reload} what="the headline numbers" />
        </Panel>
      ) : (
        <section className={styles.kpis} aria-label="Key metrics">
          <KpiCard
            hero
            index={0}
            className={styles.heroCard}
            label={isToday ? 'Live occupancy' : 'Closing occupancy'}
            live={liveOccupancy !== undefined}
            value={liveOccupancy ?? occupancy.data?.last}
            previous={occupancy.data?.lastPrev}
            format={formatInt}
            compareLabel={compareLabel}
            loading={liveOccupancy === undefined && occLoading}
            caption={
              peak && peak.avg > 0 ? (
                <>
                  Peak <strong>{formatInt(peak.avg)}</strong> at {formatHour(peak.utc, tz)}
                </>
              ) : undefined
            }
          >
            <Sparkline values={buckets.map((b) => b.avg)} />
          </KpiCard>
          <KpiCard
            index={1}
            label={isToday ? 'Footfall today' : 'Footfall'}
            value={kpis.data?.footfall}
            previous={kpis.data?.footfallPrev}
            format={formatInt}
            compareLabel={compareLabel}
            loading={kpiLoading}
            caption={kpis.data ? `≈ ${formatInt(kpis.data.footfall / hoursCovered)} entries per hour` : undefined}
          />
          <KpiCard
            index={2}
            label="Avg dwell time"
            value={kpis.data?.avgDwell}
            previous={kpis.data?.avgDwellPrev}
            format={formatDwellLong}
            compareLabel={compareLabel}
            loading={kpiLoading}
            caption={kpis.data ? `across ${formatInt(kpis.data.dwellRecords)} completed visits` : undefined}
          />
        </section>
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
            title="Occupancy through the day"
            aside={
              <div className={styles.asideRow}>
                {peak && peak.avg > 0 && (
                  <span className={styles.chip}>
                    Busiest hour · <strong>{formatHour(peak.utc, tz)}</strong>
                  </span>
                )}
                <Legend items={[{ label: 'Avg. people present', color: c.series1 }]} />
              </div>
            }
          >
            {occupancy.error ? (
              <SectionError message={occupancy.error} onRetry={occupancy.reload} what="occupancy" />
            ) : occLoading || !occupancy.data || !site ? (
              <Skeleton height={280} />
            ) : (
              <OccupancyChart
                buckets={buckets}
                timezone={tz}
                range={range}
                peak={peak}
                liveAt={isToday ? occupancy.data.cutoff : undefined}
              />
            )}
          </Panel>

          {demographics.error ? (
            <Panel>
              <SectionError message={demographics.error} onRetry={demographics.reload} what="demographics" />
            </Panel>
          ) : (
            <div className={styles.demographics}>
              <Panel index={4} title="Who's visiting">
                {demographics.loading || !demographics.data ? (
                  <Skeleton height={240} />
                ) : (
                  <DemographicsSplit buckets={demographics.data} />
                )}
              </Panel>
              <Panel
                index={5}
                title="Demographics through the day"
                aside={
                  <Legend
                    items={[
                      { label: 'Male', color: c.series1 },
                      { label: 'Female', color: c.series2 },
                    ]}
                  />
                }
              >
                {demographics.loading || !demographics.data || !site ? (
                  <Skeleton height={280} />
                ) : (
                  <DemographicsTrendChart buckets={demographics.data} timezone={tz} range={range} />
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
