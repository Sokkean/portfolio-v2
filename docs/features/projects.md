# Feature: Projects

**Phase:** MVP
**Backend module:** `backend/src/modules/projects/`
**Admin pages:** `/admin/projects`, `/admin/projects/create`, `/admin/projects/:id`
**Portal pages:** `/projects`, `/projects/:slug`, Featured Projects section on Home

## Overview

The main showcase: projects with description, screenshots, tech stack tags, demo and source links.

## Capabilities

| Actor | Can do |
|---|---|
| Visitor | Browse projects, filter by category or tech tag, search, open details, view gallery, open demo / repo |
| Admin | CRUD projects, categories and tags; upload gallery; set featured; change status; reorder; restore deleted |

## Business Flow

**Content lifecycle**
```
DRAFT ──publish──▶ PUBLISHED ──archive──▶ ARCHIVED
  ▲                    │                      │
  └────unpublish───────┘◀──────restore────────┘

SCHEDULED: published_at in the future → automatically visible when time arrives
```

**Admin**
```
Admin → /admin/projects → table (search, filter by status/category, pagination)
  → Create → title (slug auto-generated), summary, content (Markdown), category, tags,
             thumbnail + gallery from Media Library, demo URL, repo URL, featured flag
  → Save as Draft  or  Publish  or  Schedule (pick date/time)
  → PATCH /api/admin/projects/:id/status to change status later
  → Delete → soft delete → can be restored from "Trash" filter
```

**Visitor**
```
/projects → GET /api/public/projects?category=&tag=&q=&page=
  → Click card → /projects/:slug → GET /api/public/projects/:slug
  → visit counted by Umami (see Dashboard & Analytics); "View demo" click tracked as Umami event
  → "Related projects" (same tags) at the bottom
```

## Business Rules

- Slug is generated from the title, unique, editable; changing it keeps the old slug as a redirect.
- Only `PUBLISHED` projects with `published_at <= now` and `deleted_at IS NULL` are public.
- Maximum 6 featured projects; featuring a 7th asks the admin to unfeature one.
- Required to publish: title, summary, thumbnail, at least one tag.
- Gallery maximum 10 images.

## Database

```
project_categories (id, name, slug UNIQUE)
projects           (id, category_id FK, title, slug UNIQUE, summary, content,
                    thumbnail_id FK media, demo_url, repo_url, status, is_featured,
                    sort_order, published_at, deleted_at, timestamps)
                    -- title, summary, content are JSONB {en,km} (see portal/language.md)
project_images     (id, project_id FK, media_id FK, alt, sort_order)
tags               (id, name UNIQUE, slug UNIQUE, icon)     -- tech stack, shared
project_tags       (project_id, tag_id)
slug_redirects     (id, entity_type, old_slug, entity_id)
```

Enum `content_status`: `DRAFT`, `PUBLISHED`, `SCHEDULED`, `ARCHIVED`

## API

```
GET   /api/public/projects?category=&tag=&q=&featured=&page=&limit=
GET   /api/public/projects/:slug
GET   /api/public/project-categories     GET /api/public/tags
CRUD  /api/admin/projects                PATCH /api/admin/projects/:id/status
PATCH /api/admin/projects/reorder        POST  /api/admin/projects/:id/restore
CRUD  /api/admin/project-categories      CRUD  /api/admin/tags
```

## Frontend

- Pages: `projects/index.vue`, `projects/[slug].vue`, `admin/projects/index.vue`, `admin/projects/create.vue`, `admin/projects/[id].vue`
- Components: `PortalProjectCard`, `PortalProjectFilter`, `PortalGallery`, `sections/SectionProjects`, `AdminDataTable`, `AdminMarkdownEditor`
- Home section follows the section style (navigation-layout.md, "Section styles"): Cards = glass showcase cards, Editorial = numbered hairline rows, Compact = 2-column grid of small cards. The thumbnail only appears when the project has one (no empty placeholders). Buttons come from `PortalProjectLinks`.
