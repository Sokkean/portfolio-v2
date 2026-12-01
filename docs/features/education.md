# Feature: Education & Certificates

**Phase:** MVP
**Backend module:** `backend/src/modules/educations/`
**Admin pages:** `/admin/educations`
**Portal pages:** Education section on Home / About

## Overview

Degrees, courses and certificates, optionally with a credential link or file.

## Capabilities

| Actor | Can do |
|---|---|
| Visitor | See education and certificates; open credential link |
| Admin | CRUD entries, choose type (Degree / Certificate / Course), attach file or link, reorder, hide |

## Business Flow

```
Admin → /admin/educations → create / edit (type, school or issuer, title, field,
        start/end or issue date, credential URL, attachment from Media Library)
  → Save → visible on the portal
Visitor → Education section → GET /api/public/educations (grouped by type)
```

## Business Rules

- `type`: `DEGREE`, `CERTIFICATE`, `COURSE`.
- Certificates use `issue_date` (and optional `expiry_date`) instead of start/end dates.
- Degrees and courses show their period by **year** on the portal ("2019 – 2023"); certificates show month and year.
- Expired certificates are still shown, labeled "Expired".

## Database

```
educations (id, type, institution, title, field, start_date, end_date, issue_date,
            expiry_date, credential_url, attachment_id FK media, description,
            sort_order, is_visible, timestamps)
```

## API

```
GET   /api/public/educations
CRUD  /api/admin/educations          PATCH /api/admin/educations/reorder
```

## Frontend

- Pages: `admin/educations.vue`
- Components: `sections/SectionEducation`
