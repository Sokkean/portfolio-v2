# Portal Feature: Language (English / Khmer)

**Phase:** Data model in **MVP**, language switcher in **Phase 3**
**Toggle key:** `portal_language_switch` (Phase 3)
**Admin pages:** content forms get language tabs in Phase 3

## Overview

The site launches in **English only**, but every translatable text field is stored as JSON with one key per language **from the first migration**. Adding Khmer later is then a frontend + admin-form change only, with no database migration.

## Data Model (MVP)

Every human-readable text field that visitors see is a `Json` column in Prisma:

```
projects.title     JSONB  { "en": "Portfolio API" }              -- MVP: only "en" filled
projects.summary   JSONB  { "en": "...", "km": "..." }            -- Phase 3: "km" added
```

Applies to: profile (title, bio), skills (name only if needed), experience (position, description), projects (title, summary, content), portal sections (headings, texts), services, testimonials, posts, SEO fields.

Does **not** apply to: slugs, emails, URLs, names of companies/technologies, enums.

**Shared code (write once):**
- Backend `common/types/translatable.ts`: `type Translatable = { en: string; km?: string }` + `TranslatableDto` (class-validator: `en` required, `km` optional).
- Backend `common/utils/translate.ts`: `pick(field, locale)` → returns `field[locale] ?? field.en`.
- Public endpoints accept `?locale=en|km` (default `en`) and return plain strings already picked, so the portal never handles the JSON shape.
- Admin endpoints return and accept the full `{ en, km }` object.

## Phase 3: Switcher

### What Visitors Get
- Language switch (EN / ខ្មែរ) in the navbar.
- URLs with prefix for Khmer: `/km/projects/...`; English has no prefix.
- Choice remembered in a cookie; first visit uses the browser language.
- Khmer font (Kantumruy Pro or Noto Sans Khmer) loaded only for Khmer.

### Business Flow
```
Admin edits a project → tabs [English] [Khmer] → fills both → save
Visitor clicks "ខ្មែរ" → /km/... → API called with ?locale=km → Khmer text (English fallback per field)
```

### Business Rules
- English is required; Khmer is optional (fallback to English per field).
- Slugs are the same in both languages.
- Each page has `hreflang` links for SEO.
- If the switcher is inactive, `/km/*` redirects to English.

## Frontend (Phase 3)

- Module: `@nuxtjs/i18n` (strategy `prefix_except_default`)
- UI labels in `i18n/locales/en.json`, `km.json` (MVP already puts UI labels in `en.json` so nothing is hard-coded)
- Components: `PortalLanguageSwitch`, `AdminLocaleTabs`
