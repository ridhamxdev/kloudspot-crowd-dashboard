import { getDemographics, getDwell, getEntries, getFootfall, getOccupancy } from '../api/endpoints'
import type { Site } from '../api/types'
import { useAsync } from '../hooks/useAsync'
import { DAY_MS, dateIn, dayRange, shiftDate } from '../lib/time'

/*
 * Overview data, split into three independent requests groups so each section
 * renders as soon as its own data arrives (the staging server is slow, and
 * one slow endpoint shouldn't hold back the rest).
 *
 * Comparisons are like-for-like: for "today" we compare against yesterday up
 * to the same time of day; for a past day, against the whole previous day.
 */

interface Windows {
  /** Selected day up to the cutoff. */
  cur: { siteId: string; fromUtc: number; toUtc: number }
  /** Same span on the previous day. */
  prev: { siteId: string; fromUtc: number; toUtc: number }
  dayStart: number
  /** "Now" for today (rounded to the minute), else end of day. */
  cutoff: number
}

/**
 * Query windows for a site/day. "Now" is rounded down to the minute so repeated
 * renders within a minute produce identical requests (and hit the request cache).
 */
function windows(site: Site, date: string, isToday: boolean): Windows {
  const day = dayRange(date, site.timezone)
  const now = Math.floor(Date.now() / 60_000) * 60_000
  const cutoff = isToday ? Math.min(now, day.toUtc) : day.toUtc
  const prevFrom = dayRange(shiftDate(date, -1), site.timezone).fromUtc
  return {
    cur: { siteId: site.siteId, fromUtc: day.fromUtc, toUtc: cutoff },
    prev: { siteId: site.siteId, fromUtc: prevFrom, toUtc: prevFrom + (cutoff - day.fromUtc) },
    dayStart: day.fromUtc,
    cutoff,
  }
}

export interface KpiData {
  footfall: number
  footfallPrev: number
  avgDwell: number
  avgDwellPrev: number
  /** Completed visits behind the dwell average. */
  dwellRecords: number
}

/** Footfall and dwell for the day and the comparison window. */
export function useKpis(site: Site | null, date: string, isToday: boolean) {
  return useAsync<KpiData>(
    async () => {
      const { cur, prev } = windows(site!, date, isToday)
      const [ff, ffPrev, dw, dwPrev] = await Promise.all([
        getFootfall(cur),
        getFootfall(prev),
        getDwell(cur),
        getDwell(prev),
      ])
      return {
        footfall: ff.footfall,
        footfallPrev: ffPrev.footfall,
        avgDwell: dw.avgDwellMinutes,
        avgDwellPrev: dwPrev.avgDwellMinutes,
        dwellRecords: dw.dwellRecords,
      }
    },
    [site?.siteId, date, isToday],
    !!site,
  )
}

/**
 * Hourly occupancy for the day, plus the values the Live Occupancy card needs.
 * One request covers yesterday-through-now, then is split locally, which saves
 * a round trip to the slow backend.
 */
export function useOccupancy(site: Site | null, date: string, isToday: boolean) {
  return useAsync(
    async () => {
      const { prev, dayStart, cutoff } = windows(site!, date, isToday)
      const res = await getOccupancy({ siteId: site!.siteId, fromUtc: prev.fromUtc, toUtc: cutoff })
      const all = res.buckets ?? []
      // Buckets are aligned to UTC hours, so for half-hour zones (IST) one starts
      // before local midnight. Keep only buckets that start inside each window.
      const buckets = all.filter((b) => b.utc >= dayStart)
      const prevBuckets = all.filter((b) => b.utc >= prev.fromUtc && b.utc < prev.toUtc)
      return {
        buckets,
        last: buckets.at(-1)?.avg ?? 0,
        lastPrev: prevBuckets.at(-1)?.avg ?? 0,
        cutoff,
      }
    },
    [site?.siteId, date, isToday],
    !!site,
  )
}

/** Hourly male/female presence for the day. */
export function useDemographics(site: Site | null, date: string, isToday: boolean) {
  return useAsync(
    async () => {
      const { cur, dayStart } = windows(site!, date, isToday)
      const res = await getDemographics(cur)
      return (res.buckets ?? []).filter((b) => b.utc >= dayStart)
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
    async () => {
      const now = Math.floor(Date.now() / 3_600_000) * 3_600_000 // hour-rounded → cacheable
      const res = await getEntries({
        siteId: site!.siteId,
        fromUtc: now - 180 * DAY_MS,
        toUtc: now,
        pageNumber: 1,
        pageSize: 1,
      })
      const newest = res.records[0]?.entryUtc
      return newest ? dateIn(newest, site!.timezone) : null
    },
    [site?.siteId],
    enabled && !!site,
  )
}
