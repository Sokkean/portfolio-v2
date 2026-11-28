# Feature: Dashboard & Analytics

**Phase:** MVP
**Backend module:** `backend/src/modules/dashboard/`
**Admin pages:** `/admin` (dashboard home)
**Portal pages:** none (Umami script on every public page)

## Overview

The first screen after login: key numbers from our own database plus visitor statistics from **Umami**, a privacy-friendly, cookie-less analytics tool. We do **not** build our own tracking (no page-view table, no IP hashing, no aggregation jobs).

## Capabilities

| Actor | Can do |
|---|---|
| Visitor | Nothing (visits counted anonymously by Umami, no cookies) |
| Admin | See totals, unread messages, recent activity, visitor stats; open the full Umami dashboard |

## Business Flow

**Tracking**
```
Visitor opens a public page → Umami script (loaded in nuxt.config.ts, portal only, not /admin)
  → Umami records the page view (no cookies, no personal data)
  → Custom events: umami.track('cv-download'), umami.track('contact-submit'), umami.track('project-demo-click')
```

**Dashboard**
```
Login → /admin → GET /api/admin/dashboard?range=30d
  → From our database: projects (published / draft), unread messages, CV downloads,
                       5 latest messages, recently edited content
  → From Umami API (server-side, token never sent to the browser):
                       visitors and page views per day, top pages, top referrers, countries
  → "Open full analytics" link → Umami dashboard
```

## Business Rules

- Umami is loaded only on the public portal, never on `/admin`.
- Umami API token stays on the backend; the dashboard calls our API, which calls Umami.
- If Umami is unreachable, the dashboard still shows database totals and a "Stats unavailable" note.
- Dashboard response cached for 5 minutes.
- `projects.view_count` is not stored; project popularity comes from Umami "top pages".

## Database

No analytics tables. Counts come from existing tables (`projects`, `contact_messages`, `profile.cv_download_count`).

## API

```
GET /api/admin/dashboard?range=7d|30d|90d
```

## Frontend

- Pages: `admin/index.vue`
- Components: `AdminStatCard`, `AdminViewsChart`, `AdminTopContent`, `AdminRecentMessages`
- Umami: script tag via `app.head` in `nuxt.config.ts` (or `nuxt-umami` module), disabled on `/admin/**`; composable `useTrack()` wraps `umami.track()` for custom events
