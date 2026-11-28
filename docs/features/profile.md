# Feature: Profile & CV

**Phase:** MVP
**Backend module:** `backend/src/modules/profile/`
**Admin pages:** `/admin/profile`
**Portal pages:** used on Home, About, Contact, footer

## Overview

Personal information about the portfolio owner: name, job title, photo, contact details, social links and the downloadable CV. Page layout and wording around this data is managed by [Portal Content](portal-content.md).

**Single source of truth:** name, job title, photo, email, phone, location and social links exist **only here**. The hero ("Hi, I'm **Sokkean**", subtitle, photo), the About section, the footer and the contact section all read them from Profile; Portal Content never stores its own copy.

## Capabilities

| Actor | Can do |
|---|---|
| Visitor | See name, title, photo, social links; download CV |
| Admin | Edit profile fields, upload/replace CV (PDF), manage social links (add, edit, reorder, hide) |

## Business Flow

```
Admin → /admin/profile → GET /api/admin/profile
  → Edit fields, pick avatar from Media Library, upload CV PDF
  → PUT /api/admin/profile → saved → public cache invalidated

Visitor clicks "Download CV" → GET /api/public/profile/cv
  → cv_download_count +1 → file served (Content-Disposition: attachment)
```

## Business Rules

- Exactly one profile row (singleton); created by the seed script.
- CV must be a PDF ≤ 5 MB; uploading a new CV replaces the old one.
- Social link platform is chosen from a list (GitHub, LinkedIn, Facebook, Telegram, X, YouTube, Email, Other).
- `available_for_hire` shows an "Open for work" badge on the portal.

## Database

```
profile      (id, full_name, title JSONB {en,km}, bio JSONB {en,km}, avatar_id FK media, cv_id FK media, email, phone,
              location, years_experience, available_for_hire, cv_download_count, updated_at)
social_links (id, platform, url, icon, sort_order, is_visible)
```

## API

```
GET   /api/public/profile             GET /api/public/profile/cv
GET   /api/admin/profile              PUT /api/admin/profile
CRUD  /api/admin/social-links         PATCH /api/admin/social-links/reorder
```

## Frontend

- Pages: `admin/profile.vue` (tabs: Profile, CV, Social links)
- Components: `PortalSocialLinks`, `AdminImageUpload`
