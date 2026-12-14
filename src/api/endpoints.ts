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

/** One typed function per backend endpoint. Every call accepts an AbortSignal. */

export async function login(email: string, password: string) {
  const { data } = await api.post<{ token: string }>('/auth/login', { email, password })
  return data.token
}

export async function getSites(signal?: AbortSignal) {
  const { data } = await api.get<Site[]>('/sites', { signal })
  return data
}

export async function getFootfall(q: RangeQuery, signal?: AbortSignal) {
  const { data } = await api.post<FootfallResponse>('/analytics/footfall', q, { signal })
  return data
}

export async function getDwell(q: RangeQuery, signal?: AbortSignal) {
  const { data } = await api.post<DwellResponse>('/analytics/dwell', q, { signal })
  return data
}

export async function getOccupancy(q: RangeQuery, signal?: AbortSignal) {
  const { data } = await api.post<BucketResponse<OccupancyBucket>>('/analytics/occupancy', q, { signal })
  return data
}

export async function getDemographics(q: RangeQuery, signal?: AbortSignal) {
  const { data } = await api.post<BucketResponse<DemographicsBucket>>('/analytics/demographics', q, {
    signal,
  })
  return data
}

export async function getEntries(q: EntriesQuery, signal?: AbortSignal) {
  const { data } = await api.post<EntriesResponse>('/analytics/entry-exit', q, { signal })
  return data
}
