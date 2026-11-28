# Portal Feature: Error & Maintenance Pages

**Phase:** MVP
**Toggle:** always on (maintenance mode is switched in [Site Settings](../settings.md))
**Admin pages:** `/admin/settings` (maintenance tab), `/admin/portal` (error page texts)

## Overview

Friendly pages when something is missing, broken or under maintenance, styled with the current theme.

## What Visitors Get

| Page | When | Content |
|---|---|---|
| **404 Not Found** | Unknown URL, unpublished item, inactive feature | Message, search box (if search active), buttons "Home" and "Projects" |
| **500 Server Error** | API down or unexpected error | Apology message, "Try again" button |
| **Maintenance** | Maintenance mode on | Message from admin, expected return time, social links |

## Business Flow

```
Visitor opens /projects/unknown → API 404 → Nuxt createError({ statusCode: 404 }) → error.vue
Admin turns maintenance on → visitors see the maintenance page (HTTP 503 + Retry-After)
  → Logged-in admins still see the real site with a "Maintenance mode is on" bar
```

## Business Rules

- Error and maintenance texts are editable in admin; defaults are seeded.
- 404 pages return a real 404 status (not 200) for SEO.
- Maintenance mode returns 503 so search engines don't drop the site.
- Error details (stack traces) are never shown to visitors; they are logged on the server.

## Frontend

- `app/error.vue` (handles 404 and 500), `PortalMaintenance` component
- Global middleware `maintenance.global.ts` (checks settings, skips `/admin/**`)
