# Feature: Services

**Phase:** Phase 2
**Backend module:** `backend/src/modules/services/`
**Admin pages:** `/admin/services`
**Portal pages:** Services section on Home

## Overview

What the owner offers (e.g. "API Development", "Database Design", "System Architecture").

## Capabilities

| Actor | Can do |
|---|---|
| Visitor | See services; click "Get a quote" to go to Contact with the service pre-selected |
| Admin | CRUD services, set icon, reorder, hide |

## Business Flow

```
Admin → /admin/services → create / edit (title, short description, icon, features list)
  → Reorder by drag and drop → save
Visitor → Services section → GET /api/public/services
  → "Get a quote" → /contact?service=<id> → subject pre-filled
```

## Business Rules

- Maximum 8 visible services.
- `features` is a short bullet list (max 6 items).

## Database

```
services (id, title, description, icon, features JSONB, sort_order, is_visible, timestamps)
```

## API

```
GET   /api/public/services
CRUD  /api/admin/services          PATCH /api/admin/services/reorder
```

## Frontend

- Pages: `admin/services.vue`
- Components: `PortalServiceCard`, `sections/SectionServices`
