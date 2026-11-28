# Feature: Blog (optional)

**Phase:** Phase 3
**Backend module:** `backend/src/modules/posts/`
**Admin pages:** `/admin/posts`, `/admin/posts/create`, `/admin/posts/:id`
**Portal pages:** `/blog`, `/blog/:slug`, Latest Posts section on Home

## Overview

Articles written in Markdown, with tags, cover image and scheduled publishing.

## Capabilities

| Actor | Can do |
|---|---|
| Visitor | Browse posts, filter by tag, search, read a post, see reading time and related posts |
| Admin | CRUD posts, Markdown editor with image insert, schedule publish, restore deleted |

## Business Flow

Uses the same lifecycle as [Projects](projects.md) (`DRAFT → PUBLISHED / SCHEDULED → ARCHIVED`).

```
Admin → /admin/posts/create → title, excerpt, content (Markdown, live preview),
        cover image, tags, SEO title/description
  → Save draft / Publish / Schedule
  → Scheduled posts become visible automatically when published_at <= now

Visitor → /blog?tag=&q=&page= → /blog/:slug
  → reading time calculated (≈ 200 words/min); visits counted by Umami
```

## Business Rules

- Slug unique; old slugs redirect (shared `slug_redirects` table).
- Markdown is rendered to HTML and sanitized server-side.
## Database

```
posts     (id, title, slug UNIQUE, excerpt, content, cover_id FK media, status,
           seo_title, seo_description, reading_time,
           author_id FK users, published_at, deleted_at, timestamps)
post_tags (post_id, tag_id)
```

## API

```
GET   /api/public/posts?tag=&q=&page=     GET /api/public/posts/:slug
CRUD  /api/admin/posts                    PATCH /api/admin/posts/:id/status
POST  /api/admin/posts/:id/restore
```

## Frontend

- Pages: `blog/index.vue`, `blog/[slug].vue`, `admin/posts/*`
- Components: `PortalPostCard`, `PortalProse` (typography), `sections/SectionBlog`, `AdminMarkdownEditor`
