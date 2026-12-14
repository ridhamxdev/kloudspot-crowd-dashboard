/**
 * Response shapes of the Kloudspot hiring API.
 *
 * Swagger documents only part of these shapes, so the types below come from
 * real responses captured from the staging server. Fields Swagger omits
 * (`gender`, `buckets`, `timezone`) are marked.
 */

export interface Zone {
  zoneId: string
  name: string
  securityLevel: 'high' | 'medium' | 'low'
}

export interface Site {
  siteId: string
  name: string
  city: string
  country: string
  /** IANA zone, e.g. "Asia/Kolkata". All "today" maths happens in this zone. */
  timezone: string
  zones: Zone[]
}

/** Every analytics endpoint takes the same body: a site and a UTC window in epoch ms. */
export interface RangeQuery {
  siteId: string
  fromUtc: number
  toUtc: number
}

export interface FootfallResponse extends RangeQuery {
  /** Count of entry events in the window (not unique visitors). */
  footfall: number
}

export interface DwellResponse extends RangeQuery {
  avgDwellMinutes: number
  dwellRecords: number
}

interface Bucket {
  /** Bucket start, epoch ms. */
  utc: number
  /** Site-local "DD/MM/YYYY HH:mm:ss". Display only; we format from `utc`. */
  local: string
}

export interface OccupancyBucket extends Bucket {
  /** Average people present during the hour. */
  avg: number
}

export interface DemographicsBucket extends Bucket {
  male: number
  female: number
}

/** Not documented in Swagger: hourly `buckets` plus the site `timezone`. */
export interface BucketResponse<B> extends RangeQuery {
  timezone: string
  buckets: B[]
}

export interface EntryRecord {
  personId: string
  personName: string
  /** Not documented in Swagger, but present in live responses. */
  gender?: 'male' | 'female' | string | null
  zoneId: string
  zoneName: string
  severity: string
  entryUtc: number
  entryLocal: string
  /** `null` while the visitor is still inside. */
  exitUtc: number | null
  exitLocal: string | null
  dwellMinutes: number | null
}

export interface EntriesResponse {
  siteId: string
  totalRecords: number
  totalPages: number
  pageNumber: number
  pageSize: number
  records: EntryRecord[]
}

export interface EntriesQuery extends RangeQuery {
  pageNumber: number
  pageSize: number
}

export type Severity = 'high' | 'medium' | 'low'

/** Socket.IO `alert` event, after normalisation (see `live/normalise.ts`). */
export interface LiveAlert {
  id: string
  ts: number
  siteId: string
  siteName?: string
  zoneName: string
  personName?: string
  action: 'entry' | 'exit'
  severity: Severity
  /** Played back from recorded data (demo), not pushed live by the server. */
  replay?: boolean
}

/** Socket.IO `live_occupancy` event, after normalisation. */
export interface LiveOccupancy {
  ts: number
  siteId: string
  siteOccupancy: number
}
