# Feature: Experience

**Phase:** MVP
**Backend module:** `backend/src/modules/experiences/`
**Admin pages:** `/admin/experiences`
**Portal pages:** Experience timeline on Home / About

## Overview

Work history shown as a timeline (company, position, dates, description).

## Capabilities

| Actor | Can do |
|---|---|
| Visitor | See the experience timeline |
| Admin | CRUD experiences, mark current job, reorder, hide |

## Business Flow

```
Admin → /admin/experiences → list → create / edit (company, position, location,
        start date, end date or "currently working here", description, tech tags)
  → Save → visible on the portal timeline
Visitor → Experience section → GET /api/public/experiences
```

## Business Rules

- `end_date` must be after `start_date`; if `is_current = true`, `end_date` is empty and shown as "Present".
- Default order: current job first, then by `start_date` descending; admin can override with `sort_order`.
- Duration (e.g. "2 yrs 3 mos") is calculated on the frontend.

## Database

```
experiences     (id, company, company_url, position, location, employment_type,
                 start_date, end_date NULL, is_current, description,
                 sort_order, is_visible, timestamps)
experience_tags (experience_id, tag_id)     -- reuses tags from Projects
```

## API

```
GET   /api/public/experiences
CRUD  /api/admin/experiences          PATCH /api/admin/experiences/reorder
```

## Frontend

- Pages: `admin/experiences.vue`
- Components: `PortalTimeline`, `sections/SectionExperience`
