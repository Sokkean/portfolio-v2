# Feature: Testimonials

**Phase:** Phase 2
**Backend module:** `backend/src/modules/testimonials/`
**Admin pages:** `/admin/testimonials`
**Portal pages:** Testimonials section on Home

## Overview

Quotes from clients and colleagues shown as a carousel.

## Capabilities

| Actor | Can do |
|---|---|
| Visitor | See approved testimonials |
| Admin | CRUD testimonials, approve / hide, reorder |

## Business Flow

```
Admin → /admin/testimonials → add (name, position, company, avatar, content, rating 1–5)
  → Approve (is_visible = true) → appears in the portal carousel
Visitor → Testimonials section → GET /api/public/testimonials
```

## Business Rules

- Only `is_visible = true` testimonials are public.
- Content maximum 500 characters.
- If no avatar, show initials.

## Database

```
testimonials (id, name, position, company, avatar_id FK media, content, rating 1-5,
              sort_order, is_visible, timestamps)
```

## API

```
GET   /api/public/testimonials
CRUD  /api/admin/testimonials          PATCH /api/admin/testimonials/reorder
```

## Frontend

- Pages: `admin/testimonials.vue`
- Components: `PortalTestimonialCarousel`, `sections/SectionTestimonials`
