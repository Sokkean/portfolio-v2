# Feature: Skills

**Phase:** MVP
**Backend module:** `backend/src/modules/skills/`
**Admin pages:** `/admin/skills`
**Portal pages:** Skills section on Home / About

## Overview

Technical skills grouped by category (e.g. Backend, Frontend, Database, DevOps), each with an icon and proficiency level.

## Capabilities

| Actor | Can do |
|---|---|
| Visitor | See skills grouped by category |
| Admin | CRUD categories and skills, set level and icon, reorder by drag and drop, hide |

## Business Flow

```
Admin → /admin/skills → list grouped by category
  → Add / edit skill (name, category, level 0–100, icon) → save
  → Drag to reorder → PATCH /api/admin/skills/reorder
Visitor → Skills section → GET /api/public/skills → grouped and ordered
```

## Business Rules

- Skill name is unique within a category.
- A category with skills cannot be deleted (move or delete the skills first).
- Hidden skills (`is_visible = false`) are not returned by the public API.
- Icon is an Iconify name (e.g. `logos:nestjs`) rendered with `@nuxt/icon`.

## Database

```
skill_categories (id, name UNIQUE, sort_order)
skills           (id, category_id FK, name, level 0-100, icon, sort_order, is_visible)
```

## API

```
GET   /api/public/skills                       (grouped by category)
CRUD  /api/admin/skill-categories              PATCH /api/admin/skill-categories/reorder
CRUD  /api/admin/skills                        PATCH /api/admin/skills/reorder
```

## Frontend

- Pages: `admin/skills.vue`
- Components: `sections/SectionSkills`, `PortalListRow`
- Portal layout: editorial rows, one per category: the category name and tool count in the left column, the skills as icon + name on the right, separated by hairlines (the accent line draws across a row on hover). The proficiency level is shown as a tooltip.
