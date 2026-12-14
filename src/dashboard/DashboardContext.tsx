import { createContext, use, useCallback, useMemo, type ReactNode } from 'react'
import { useSearchParams } from 'react-router'
import { getSites } from '../api/endpoints'
import type { Site } from '../api/types'
import { useAsync } from '../hooks/useAsync'
import { dayRange, todayIn } from '../lib/time'

/**
 * The filters every page shares: which site, and which local day.
 *
 * Both live in the URL (`?site=<id>&date=YYYY-MM-DD`), so a view can be
 * bookmarked or shared, survives a refresh, and works with the back button.
 * With no `date`, the dashboard shows "today" in the site's own timezone.
 */

interface DashboardState {
  sites: Site[]
  sitesLoading: boolean
  sitesError: string | null
  reloadSites: () => void
  site: Site | null
  /** Selected local day, "YYYY-MM-DD". */
  date: string
  isToday: boolean
  /** UTC window of the selected day. */
  range: { fromUtc: number; toUtc: number }
  setSite: (siteId: string) => void
  setDate: (date: string) => void
}

const DashboardContext = createContext<DashboardState | null>(null)

export function DashboardProvider({ children }: { children: ReactNode }) {
  const [params, setParams] = useSearchParams()
  const { data: sites = [], loading, error, reload } = useAsync((signal) => getSites(signal), [])

  const site = sites.find((s) => s.siteId === params.get('site')) ?? sites[0] ?? null
  const timezone = site?.timezone ?? 'UTC'
  const today = todayIn(timezone)
  const requested = params.get('date')
  // Ignore malformed or future dates from a hand-edited URL.
  const date = requested && /^\d{4}-\d{2}-\d{2}$/.test(requested) && requested <= today ? requested : today

  const update = useCallback(
    (key: string, value: string | null) =>
      setParams((prev) => {
        const next = new URLSearchParams(prev)
        if (value) next.set(key, value)
        else next.delete(key)
        return next
      }),
    [setParams],
  )

  const setSite = useCallback((siteId: string) => update('site', siteId), [update])
  // "Today" is stored as no param, so a bookmark keeps meaning "today".
  const setDate = useCallback((d: string) => update('date', d === today ? null : d), [update, today])

  const value = useMemo<DashboardState>(
    () => ({
      sites,
      sitesLoading: loading,
      sitesError: error,
      reloadSites: reload,
      site,
      date,
      isToday: date === today,
      range: dayRange(date, timezone),
      setSite,
      setDate,
    }),
    [sites, loading, error, reload, site, date, today, timezone, setSite, setDate],
  )
  return <DashboardContext value={value}>{children}</DashboardContext>
}

export function useDashboard(): DashboardState {
  const ctx = use(DashboardContext)
  if (!ctx) throw new Error('useDashboard must be used inside <DashboardProvider>')
  return ctx
}
