# Backend API notes

Swagger (`/api-docs/`) is the authoritative contract, but it leaves several response shapes undocumented. The notes below come from calling the staging server directly (December 2026), and the frontend types in `src/api/types.ts` match them.

Base URL: `https://hiring-dev.internal.kloudspot.com`

## Auth

`POST /api/auth/login` with body `{ email, password }`

- `200` returns `{ "token": "<JWT>" }`. The token lasts **1 hour**. Its claims are `sub, email, name, role, iat, exp`.
- `401` returns `{ "errorMessage": "Invalid credentials" }`.

Protected endpoints need `Authorization: Bearer <token>`. Without it they return `401 { "message": "Missing Authorization header" }`.

## Sites

`GET /api/sites` returns an array of `{ siteId, name, city, country, timezone, zones[] }`. The list has grown during the assessment: at first three sites, Dubai Mall (`Asia/Dubai`), San Francisco International Airport (`America/Los_Angeles`) and Phoenix Marketcity Bengaluru (`Asia/Kolkata`), and later five, adding Tokyo Station (`Asia/Tokyo`) and Marina Bay Sands (`Asia/Singapore`). The UI reads the list at runtime and hard-codes nothing.

## Analytics

Every endpoint is a `POST` with body `{ siteId, fromUtc, toUtc }` in epoch milliseconds. A missing `siteId` returns `400 { "error": "siteId required" }`.

| Endpoint                      | Response                                                                   | Not in Swagger           |
| ----------------------------- | -------------------------------------------------------------------------- | ------------------------ |
| `/api/analytics/footfall`     | `{ siteId, fromUtc, toUtc, footfall }`, where footfall counts entry events | —                        |
| `/api/analytics/dwell`        | `{ …, avgDwellMinutes, dwellRecords }`                                     | —                        |
| `/api/analytics/occupancy`    | `{ …, timezone, buckets: [{ utc, local, avg }] }`                          | the whole response shape |
| `/api/analytics/demographics` | `{ …, timezone, buckets: [{ utc, local, male, female }] }`                 | the whole response shape |
| `/api/analytics/entry-exit`   | `{ siteId, totalRecords, totalPages, pageNumber, pageSize, records[] }`    | `records[].gender`       |

Details:

- **Buckets** are hourly and aligned to UTC hours. For half-hour timezones such as IST, they start at `xx:30` local time, and the first bucket can begin before local midnight; the UI drops it.
- `local` is formatted as `DD/MM/YYYY HH:mm:ss`. The UI formats times from `utc` instead.
- **Entry records** come newest first. `exitUtc`, `exitLocal` and `dwellMinutes` are `null` while the visitor is still inside.
- **Data availability:** records exist from **21 Oct to 30 Oct 2026**, about 5,000 entries per site per day. Nothing has been recorded since.

## Simulation

`GET /api/sim/start` and `/api/sim/stop` control the live simulator. Both test accounts (role `user`) get `403 "You are not authorised to run simulation"`, so only Kloudspot can start it.

## Socket.IO

Connects to the base URL (`/socket.io/`, websocket transport, any origin allowed), with the token in the handshake `auth` payload.

The event names come from the brief ("Alert Event" and "Live Occupancy") and from other implementations of the same task. **No events were received while building this**, because the simulator was idle for a 3-minute listen. The client therefore validates payloads defensively (`src/live/normalise.ts`).

| Event            | Expected payload                                                                                                                                                      |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `alert`          | `{ ts, eventId, direction: 'entry' \| 'exit' \| 'zone-entry' \| 'zone-exit', personName, severity: 'high' \| 'medium' \| 'low', zoneId, zoneName, siteId, siteName }` |
| `live_occupancy` | `{ ts, siteId, siteOccupancy, zoneId, zoneOccupancy }`                                                                                                                |
