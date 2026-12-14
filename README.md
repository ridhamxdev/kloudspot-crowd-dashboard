# Crowd Management System — Frontend

A responsive single-page dashboard for monitoring venue crowds: **live occupancy, footfall, dwell time, demographics and visit-level entry/exit records**, with **real-time alerts over Socket.IO**.

Built for the Kloudspot Frontend Software Engineer technical assessment.

|               |                                                                                                           |
| ------------- | --------------------------------------------------------------------------------------------------------- |
| **Live demo** | **https://kloudspot-crowd-dashboard-omega.vercel.app**                                                    |
| **Stack**     | React 19 · TypeScript (strict) · Vite · React Router · Axios · Recharts · Socket.IO client · SCSS Modules |
| **Quality**   | ESLint · Prettier · Vitest + React Testing Library (39 tests)                                             |

---

## Contents

1. [Features](#features)
2. [Quick start](#quick-start)
3. [Scripts](#scripts)
4. [Configuration](#configuration)
5. [Project structure](#project-structure)
6. [Architecture](#architecture)
7. [Design & motion](#design--motion)
8. [Accessibility](#accessibility)
9. [Testing](#testing)
10. [Deployment](#deployment)
11. [Decisions & trade-offs](#decisions--trade-offs)
12. [Known limitations](#known-limitations)

---

## Features

**Login**

- Email/password form with a masked password and a show/hide toggle.
- Inline validation and server errors (e.g. _Invalid credentials_), with a loading state while signing in.
- When a session expires the user is sent back here with a notice, and returns to the page they were on after logging in.

**Overview dashboard**

- KPI cards for **Live Occupancy**, **Today's Footfall** and **Avg Dwell Time**, each compared with yesterday. Numbers count up on load.
- **Occupancy timeline**: hourly averages across the whole day, with a **LIVE** marker at the current time.
- **Demographics**: a male/female donut and a male-vs-female trend chart.
- **Site picker:** an accessible custom listbox showing each site's city, country and timezone, operable by keyboard. Plus a **date filter** with a one-tap _Today_ reset. Today is calculated in the **site's own timezone**.
- If a day has no data, an empty state offers **"Jump to latest data"**, found by asking the API for its newest record.

**Crowd Entries**

- Paginated table (10 per page) with visitor, sex, entry, exit and dwell time. Visitors still inside are labelled **Inside**.
- **Export page (CSV):** formula-safe, Excel-friendly (UTF-8 BOM), with times in the site's timezone.
- On phones, each row becomes a compact labelled card, so there's no sideways scrolling.
- Pagination with ellipses (`‹ 1 2 3 4 … 500 ›`). The current page stays visible, dimmed, while the next one loads, so the layout doesn't jump.

**Real-time (Socket.IO)**

- **Event replay (demo):** the staging simulator is often idle, so the alerts drawer can replay a site's latest _recorded_ entries and exits through the same alert pipeline. Each replayed alert is labelled **Replay**, a progress bar shows playback, and live occupancy is never altered.

- `alert` events appear in a slide-in **Alerts drawer**. Each shows a severity badge (High, Medium or Low); the bell shows an unread count and wiggles when a new alert arrives.
- `live_occupancy` events update the Live Occupancy card in place, with no polling.
- The drawer also shows the connection status: Live, Connecting or Offline.

**Everywhere**

- Protected routes, automatic logout when the JWT expires, and logout on any `401`.
- Loading skeletons, error states with Retry, and empty states that suggest a next step.
- The selected site and date live in the URL (`?site=…&date=…`), so views can be bookmarked and shared, survive a refresh, and work with the back button.

## Quick start

Requires **Node 22.13+** (see `.nvmrc`).

```bash
npm install
npm run dev          # http://localhost:5173
```

Log in with one of the staging test accounts Kloudspot provided in the assessment email.

## Scripts

| Command             | What it does                                                                |
| ------------------- | --------------------------------------------------------------------------- |
| `npm run dev`       | Start the dev server with hot reload                                        |
| `npm run build`     | Type-check and build a production bundle into `dist/`                       |
| `npm run preview`   | Serve the production build locally                                          |
| `npm run test`      | Run the unit and component tests once (`test:watch` re-runs them on change) |
| `npm run lint`      | ESLint, including the React Hooks / React Compiler rules                    |
| `npm run format`    | Format with Prettier (`format:check` only verifies formatting)              |
| `npm run typecheck` | `tsc -b` in strict mode                                                     |
| `npm run check`     | lint + format check + typecheck + tests (the CI gate)                       |

## Configuration

Copy `.env.example` to `.env` to override the defaults:

| Variable            | Default                                     | Purpose                                                 |
| ------------------- | ------------------------------------------- | ------------------------------------------------------- |
| `VITE_API_BASE_URL` | `https://hiring-dev.internal.kloudspot.com` | Backend origin for both REST (`/api/...`) and Socket.IO |

No secrets live in the repository; credentials are only typed into the login form.

## Project structure

```
src/
├── api/                  # HTTP layer
│   ├── client.ts         #   axios instance, auth header + 401 interceptors, error messages
│   ├── endpoints.ts      #   one typed function per backend endpoint
│   └── types.ts          #   response shapes (checked against live responses)
├── auth/                 # Session
│   ├── AuthContext.tsx   #   login/logout, token storage, expiry timer
│   ├── RequireAuth.tsx   #   route guard
│   └── jwt.ts            #   reads `exp` / `name` from the token
├── dashboard/            # Shared page state + data
│   ├── DashboardContext.tsx  # sites, selected site & date (URL-backed)
│   └── useOverview.ts    #   parallel fetch for the Overview page
├── live/                 # Real-time
│   ├── LiveContext.tsx   #   single Socket.IO connection, alerts + live occupancy
│   └── normalise.ts      #   defensive parsing of socket payloads
├── hooks/                # useAsync (abortable fetching), useCountUp, useReducedMotion
├── lib/                  # Pure helpers: timezone maths, number and duration formatting
├── components/
│   ├── layout/           # AppLayout (sidebar + top bar), SiteSelect, PageHeader, AlertsDrawer, icons
│   ├── overview/         # KpiCard
│   ├── charts/           # OccupancyChart, DemographicsDonut, DemographicsTrendChart, theme
│   ├── entries/          # EntriesTable, Pagination
│   └── ui/               # Panel, Skeleton, StateMessage
├── pages/                # LoginPage, OverviewPage, EntriesPage
├── styles/               # global.scss (design tokens), _motion.scss (shared keyframes)
└── test/                 # test setup + auth flow tests
docs/API_NOTES.md         # what the backend actually returns, and where it differs from Swagger
```

Each component sits next to its `.module.scss` file, and tests sit next to the code they test.

## Architecture

```
            ┌──────────── AuthProvider (token, expiry, 401 → logout)
            │   ┌──────── DashboardProvider (sites, ?site, ?date → UTC range)
 App ───────┤   │   ┌──── LiveProvider (one Socket.IO connection)
            │   │   │        alerts[] · occupancy{siteId → n}
            │   │   └──── AppLayout → Overview | Entries
            └── /login
```

**Data fetching.** `useAsync` runs a request whenever its inputs change and stops listening to the previous one, so a slow response for an old site or date can never overwrite newer data. The Overview page is split into three independent sections: KPIs (footfall and dwell, today and the comparison window), occupancy (one 2-day request split locally into today and yesterday) and demographics. Each section loads, fails and retries on its own, so one slow endpoint doesn't hold back the rest.

**Slow backend.** Under load, the staging analytics endpoints take 30–60 seconds per call, and the server keeps working on a request even after the browser cancels it. So:

- identical requests share one in-flight call, and results are kept for 2 minutes. This covers React StrictMode's double effects, switching back to a site, and revisiting a page.
- "now" is rounded to the minute, so repeated loads produce identical, cacheable queries.
- the timeout is 90 seconds.
- after 6 seconds of loading, a notice says the data server is slow, so the page doesn't look broken.

**Timezones.** The API works in UTC epoch milliseconds, but "today" means today **in the site's timezone**: Dubai, Los Angeles and Bengaluru all differ. `lib/time.ts` converts a local date into a UTC window using `Intl` and handles daylight-saving changes; for example, 1 Nov in Los Angeles is a 25-hour day. Axis labels and table times use the site's timezone too, never the browser's.

**Comparisons.** Today is compared with **yesterday up to the same time of day**, and a past day with the whole previous day. If the previous value is 0 the card says _No data_ instead of showing an infinite percentage.

**Live values.** The REST API has no endpoint for current occupancy, so the card starts from the latest hourly average and is then overwritten by `live_occupancy` events for the selected site.

**Session.** The JWT is stored in `sessionStorage`, so it survives a refresh but not closing the tab. It is never logged or put in a URL. A timer logs the user out when `exp` passes (tokens last 1 hour), and the axios interceptor ends the session on any `401`. Socket.IO sends the token in the handshake's `auth` payload.

**Code splitting.** The dashboard pages and Recharts load lazily, so the login screen downloads only a small bundle.

## Design & motion

It keeps the prototype's screens and the information on them, in its own visual language:

- **Light and dark themes.** A toggle with a sun-to-moon animation. The saved choice, or the operating system's setting, is applied before the first paint, so the page never flashes. Both themes share one set of design tokens.
- **Icon-rail navigation.** On desktop the sidebar is a slim rail that expands over the content on hover, with a short delay so it doesn't flicker, or on keyboard focus. It can be pinned open, and the content never shifts. On mobile it's an off-canvas drawer.
- **Bento overview.** A large live-occupancy card with a trend sparkline and the day's peak; compact footfall and dwell cards with coloured change badges and supporting figures (entries per hour, completed visits).
- **"Who's visiting" unit chart.** 20 people icons, each about 5% of visitors, instead of a donut, plus the average number present per hour.
- **Busiest-hour insight.** A chip on the occupancy chart and a peak marker on the line.
- **Segmented date control.** Today, Yesterday, or any date from the calendar.
- **Login.** A split screen with an animated crowd-flow illustration: dots streaming through a gate.
- **Type.** Plus Jakarta Sans with tabular figures, a faint dot-grid canvas, and 14px-radius cards.

Motion is used to support the content:

| Where                       | Animation                                                                                     |
| --------------------------- | --------------------------------------------------------------------------------------------- |
| Page and cards              | Staggered rise-in on load; cards lift and show an accent bar on hover                         |
| KPI numbers                 | Count up with ease-out; live updates glide from the old value                                 |
| Charts                      | Lines draw in; the female series starts slightly after the male one; LIVE marker              |
| Live badge / connection dot | Pulsing ring                                                                                  |
| Alerts                      | Drawer slides in; items slide in one after another; bell wiggles and badge pops on new alerts |
| Tables                      | Rows fade in one after another when a page loads; the page underline grows                    |
| Login                       | Slow-moving background blobs, card rises in, error message shakes, spinner on submit          |
| Loading                     | Shimmering skeletons                                                                          |

**Colour.** Chart colours were checked with a colour-vision-deficiency validator, separately for each theme against that theme's card colour. Light uses `#00897B` and `#D9702F`; dark uses `#2BB3A3` and `#E8793A`. Each pair passes the lightness, chroma, colour-blind separation and 3:1 contrast checks. Status colours (good, warning, critical) are kept for severity and trends and never reused for data series.

## Accessibility

- Everything works with the keyboard: visible focus rings, a WAI-ARIA site picker (arrows, Home/End, Enter, Escape) and a native date picker.
- The alerts drawer is a labelled dialog. Escape closes it, focus moves in when it opens and back to the bell when it closes, and the closed drawer is `inert`.
- Every chart includes a visually hidden data table for screen readers. Count-up numbers expose only the final value.
- Form errors are linked to their fields (`aria-invalid` and `aria-describedby`) and announced (`role="alert"`).
- `prefers-reduced-motion` turns off all animation, both CSS and the JavaScript count-up.
- Trends use an icon and text, never colour alone.

## Testing

```bash
npm run test
```

| Area                          | Covers                                                                                                                                                               |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `lib/time.test.ts`            | Site-timezone day windows (UTC+5:30, UTC+4), daylight-saving days, month and year boundaries                                                                         |
| `lib/format.test.ts`          | Dwell formats, percent change with a zero baseline, initials, pagination ellipses                                                                                    |
| `live/normalise.test.ts`      | Socket payload parsing, alternative field names, rejecting bad payloads                                                                                              |
| `test/auth.test.tsx`          | Redirect to login, empty-field validation, server error shown inline, password toggle, successful login lands on the dashboard, an expired stored session is cleared |
| `api/endpoints.test.ts`       | Request sharing, failures not cached (so Retry really retries), different queries kept apart                                                                         |
| `layout/SiteSelect.test.tsx`  | Shows the current site, keyboard navigation (arrows and Enter), Escape closes without changing the site                                                              |
| `lib/csv.test.ts`             | CSV quoting, formula-injection guard, line endings                                                                                                                   |
| `live/replay.test.ts`         | Replay events built from records, oldest first, flagged as replay, capped                                                                                            |
| `entries/Pagination.test.tsx` | Current page, disabled arrows, page changes                                                                                                                          |

The network and sockets are mocked; tests never call the real backend.

## Deployment

The app is a static SPA that calls the API directly from the browser. The backend allows any origin, so **no proxy or server is needed**.

**Vercel** (recommended): import the GitHub repo. The framework preset **Vite** sets build to `npm run build` and output to `dist`. `vercel.json` sends every route to `index.html`, so refreshing `/entries` works.

**Netlify**: build `npm run build`, publish `dist`. `public/_redirects` handles SPA routing.

To point at another backend, set `VITE_API_BASE_URL` in the host's environment variables.

## Decisions & trade-offs

| Decision                                           | Why                                                                                                           |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| **Context + hooks** instead of Redux               | State is small: the session, two filters and one socket feed. Context keeps it explicit with no extra library |
| **Custom `useAsync`** instead of a data library    | Five read-only endpoints; cancellation, retry and a small shared request cache take about 100 lines           |
| **SCSS Modules**                                   | Locally scoped styles, tokens as CSS variables, no runtime cost                                               |
| **CSS animations** instead of an animation library | Every effect here is achievable in CSS, and reduced motion can be handled in one place                        |
| **Filters in the URL**                             | Views can be shared and bookmarked, and the back button works                                                 |
| **Native `<select>` and `<input type="date">`**    | Accessibility and mobile support for free                                                                     |
| **TypeScript 6.0**                                 | The template's TypeScript 7 (native) has no JS API yet, which typescript-eslint needs                         |
| **ESLint** instead of the template's oxlint        | oxlint's native binary is blocked on some locked-down Windows machines; ESLint is plain JavaScript            |

## Known limitations

- **Live events weren't observed during development.** The staging simulator was idle, and the test accounts can't start it (`403`). Socket handling follows the event names `alert` and `live_occupancy` and defensively accepts several payload variants (see `docs/API_NOTES.md`).
- **The staging API is slow under load** (30–60 s per analytics call when other candidates are using it). The UI loads section by section and says when the server is slow, but the first load can still take about a minute.
- **Historical data currently ends on 30 Oct 2026**, so "Today" shows the empty state; use _Jump to latest data_.
- The JWT can't be refreshed; the API has no refresh endpoint, so users log in again after 1 hour.
- Arabic and English language switching (shown in the design) is out of scope.
