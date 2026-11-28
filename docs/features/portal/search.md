# Portal Feature: Filter & Search (in browser)

**Phase:** Phase 2
**Toggle key:** none (part of the Projects and Blog pages)
**Backend module:** none (uses the existing list endpoints)

## Overview

A portfolio has a small amount of content (10–50 projects, a few posts), so filtering and searching happen **instantly in the browser**. No search backend, no full-text index, no extra API.

## What Visitors Get

- On `/projects`: a search box + tag chips (NestJS, Laravel, PostgreSQL, ...) + category tabs.
- Results update while typing (no page reload), with a smooth fade/reorder animation.
- Filter state kept in the URL (`/projects?tag=nestjs&q=api`) so it can be shared and survives refresh.
- "No results" state with a "Clear filters" button.
- Same component on `/blog` when the blog is active.

## Business Flow

```
Visitor opens /projects → SSR loads all published projects (title, summary, tags, category, thumbnail)
  → Types "api" or clicks tag "NestJS"
  → Client filters the loaded list (title + summary + tags, case- and accent-insensitive)
  → URL query updated (router.replace, no history spam)
```

## Business Rules

- Only published projects of active features are loaded (normal public endpoint).
- If the number of projects ever exceeds ~200, switch to server-side filtering with the existing `?q=&tag=` parameters of `GET /api/public/projects` (already supported by `paginate()`).
- No search terms are sent to or stored on the server.

## Frontend

- Composable: `useListFilter(items, { fields, tagField })` → `{ query, activeTags, filtered }` (shared by Projects and Blog)
- Components: `PortalFilterBar` (search input + tag chips), `PortalEmptyState`
