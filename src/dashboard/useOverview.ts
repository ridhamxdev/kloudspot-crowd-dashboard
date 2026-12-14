import { getDemographics, getDwell, getEntries, getFootfall, getOccupancy } from '../api/endpoints'
import type { DemographicsBucket, OccupancyBucket, Site } from '../api/types'
import { useAsync } from '../hooks/useAsync'
import { DAY_MS, dateIn, dayRange, shiftDate } from '../lib/time'

export interface OverviewData {
  footfall: number
  footfallPrev: number
  avgDwell: number
  avgDwellPrev: number
  /** Last hourly occupancy of the selected day (seed for the live value). */
  lastOccupancy: number
  /** Same hour, previous day. */
  lastOccupancyPrev: number
  occupancy: OccupancyBucket[]
  demographics: DemographicsBucket[]
  /** True when the day has no recorded activity at all. */
  empty: boolean
  /** End of the loaded window: "now" for today. Where the chart's LIVE marker sits. */
  cutoff: number
}

/**
 * Loads everything the Overview page needs in one parallel batch.
 *
 * Comparisons are like-for-like: for "today" we compare against yesterday up to
 * the same time of day; for a past day, against the whole previous day.
 */
export function useOverview(site: Site | null, date: string, isToday: boolean) {
  return useAsync<OverviewData>(
    async (signal) => {
      if (!site) throw new Error('No site selected')
      const tz = site.timezone
      const day = dayRange(date, tz)
      const cutoff = isToday ? Math.min(Date.now(), day.toUtc) : day.toUtc
      const prevFrom = dayRange(shiftDate(date, -1), tz).fromUtc
      const prevTo = prevFrom + (cutoff - day.fromUtc)

      const cur = { siteId: site.siteId, fromUtc: day.fromUtc, toUtc: cutoff }
      const prev = { siteId: site.siteId, fromUtc: prevFrom, toUtc: prevTo }

      const [ff, ffPrev, dw, dwPrev, occ, occPrev, demo] = await Promise.all([
        getFootfall(cur, signal),
        getFootfall(prev, signal),
        getDwell(cur, signal),
        getDwell(prev, signal),
        getOccupancy(cur, signal),
        getOccupancy(prev, signal),
        getDemographics(cur, signal),
      ])

      // The backend aligns buckets to UTC hours, so for half-hour zones (IST) the
      // first bucket starts before local midnight. Keep only buckets in the day.
      const occupancy = (occ.buckets ?? []).filter((b) => b.utc >= day.fromUtc)
      const demographics = (demo.buckets ?? []).filter((b) => b.utc >= day.fromUtc)
      const last = (buckets: OccupancyBucket[]) => buckets.at(-1)?.avg ?? 0

      return {
        footfall: ff.footfall,
        footfallPrev: ffPrev.footfall,
        avgDwell: dw.avgDwellMinutes,
        avgDwellPrev: dwPrev.avgDwellMinutes,
        lastOccupancy: last(occupancy),
        lastOccupancyPrev: last(occPrev.buckets ?? []),
        occupancy,
        demographics,
        empty: ff.footfall === 0 && occupancy.every((b) => !b.avg),
        cutoff,
      }
    },
    [site?.siteId, date, isToday],
    !!site,
  )
}

/**
 * Finds the most recent day with recorded activity, so an empty dashboard can
 * offer a one-click jump to real data. Entries come back newest first.
 */
export function useLatestActivityDate(site: Site | null, enabled: boolean) {
  return useAsync<string | null>(
    async (signal) => {
      if (!site) return null
      const now = Date.now()
      const res = await getEntries(
        { siteId: site.siteId, fromUtc: now - 180 * DAY_MS, toUtc: now, pageNumber: 1, pageSize: 1 },
        signal,
      )
      const newest = res.records[0]?.entryUtc
      return newest ? dateIn(newest, site.timezone) : null
    },
    [site?.siteId],
    enabled && !!site,
  )
}
