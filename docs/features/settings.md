# Feature: Site Settings

**Phase:** Phase 2
**Backend module:** `backend/src/modules/settings/`
**Admin pages:** `/admin/settings`
**Portal pages:** none directly (values used across the site)

## Overview

Global, site-wide configuration that is not page content: site name, default SEO, favicon, analytics ID, maintenance mode. Page-specific text lives in [Portal Content](portal-content.md); colors and dark/light live in [Theme](theme.md).

## Capabilities

| Actor | Can do |
|---|---|
| Visitor | Nothing directly |
| Admin | Edit general settings, default SEO, integrations, turn maintenance mode on/off |

## Business Flow

```
Admin → /admin/settings → tabs: General | Default SEO | Integrations | Maintenance
  → GET /api/admin/settings → edit → PUT /api/admin/settings
  → Public settings cache invalidated

Visitor opens site → SSR GET /api/public/settings (cached)
  → If maintenance mode is on → show maintenance page (admins still see the site)
```

## Business Rules

- Settings are stored as key/value JSON; unknown keys are rejected.- Default SEO is used when a page has no own SEO from Portal Content.

| Key | Fields |
|---|---|
| `general` | siteName, tagline, logoId, faviconId, contactEmail |
| `seo` | defaultTitle, titleTemplate (`%s · Sokkean`), defaultDescription, defaultOgImageId |
| `integrations` | googleSiteVerification (Umami, Resend and Sentry keys live in `.env`, not in the database) |
| `maintenance` | enabled, message |
| `theme` | see [theme.md](theme.md) |

## Database

```
site_settings (key PK, value JSONB, updated_at)
```

## API

```
GET /api/public/settings            (only public keys)
GET /api/admin/settings             PUT /api/admin/settings
```

## Frontend

- Pages: `admin/settings/index.vue`
- Stores: `stores/settings.ts` (loaded once on SSR)
