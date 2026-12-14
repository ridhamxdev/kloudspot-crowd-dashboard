import { api } from './client'
import type {
  BucketResponse,
  DemographicsBucket,
  DwellResponse,
  EntriesQuery,
  EntriesResponse,
  FootfallResponse,
  OccupancyBucket,
  RangeQuery,
  Site,
} from './types'

/** One typed function per backend endpoint. */

export async function login(email: string, password: string) {
  const { data } = await api.post<{ token: string }>('/auth/login', { email, password })
  return data.token
}

export async function getSites(signal?: AbortSignal) {
  const { data } = await api.get<Site[]>('/sites', { signal })
  return data
}

/*
 * Analytics calls are slow on the staging server (30–60 s each under load),
 * and the server keeps working on a request even after the browser aborts it.
 * So identical requests share one in-flight promise, and results are kept for
 * a short while. That makes React StrictMode's double effects, switching back
 * to a site, or revisiting a page reuse the work instead of re-queueing it.
 *
 * Callers stop listening when they unmount (see `useAsync`); the shared request
 * itself is not aborted, because another caller may still be waiting for it.
 */
const CACHE_TTL_MS = 2 * 60_000
const cache = new Map<string, { at: number; promise: Promise<unknown> }>()

function cachedPost<T>(path: string, body: object): Promise<T> {
  const key = `${path} ${JSON.stringify(body)}`
  const hit = cache.get(key)
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.promise as Promise<T>
  const promise = api.post<T>(path, body).then((res) => res.data)
  cache.set(key, { at: Date.now(), promise })
  promise.catch(() => cache.delete(key)) // never cache failures, so Retry really retries
  return promise
}

/** Drops cached analytics (called on logout). */
export function clearAnalyticsCache() {
  cache.clear()
}

export const getFootfall = (q: RangeQuery) => cachedPost<FootfallResponse>('/analytics/footfall', q)

export const getDwell = (q: RangeQuery) => cachedPost<DwellResponse>('/analytics/dwell', q)

export const getOccupancy = (q: RangeQuery) => cachedPost<BucketResponse<OccupancyBucket>>('/analytics/occupancy', q)

export const getDemographics = (q: RangeQuery) =>
  cachedPost<BucketResponse<DemographicsBucket>>('/analytics/demographics', q)

export const getEntries = (q: EntriesQuery) => cachedPost<EntriesResponse>('/analytics/entry-exit', q)
