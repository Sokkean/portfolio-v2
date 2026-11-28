# Feature: Portal Content Management

**Phase:** Built: editor at `/admin/portal` (sections: texts, order, visibility; menu; footer; page SEO); changes go live on save. Later: draft → publish and version history.
**Backend module:** `backend/src/modules/portal/`
**Admin pages:** `/admin/portal`, `/admin/portal/navigation`, `/admin/portal/footer`, `/admin/portal/seo`, `/admin/portal/history` (Phase 3)
**Portal pages:** all

## Overview

Goal: **every piece of information shown on the web portal is editable from the admin panel.** No text, image or menu item is hard-coded in the frontend.

- **MVP:** the same tables exist and are filled by `prisma/seed.ts` (portal texts, section order, navbar, footer). The portal already reads everything from `GET /api/public/portal`; only the admin editor is missing. Changing texts in the MVP = edit the seed / database.
- **Phase 2:** admin editor with draft → publish.
- **Phase 3:** version history and restore.

Lists such as skills, projects, experience and testimonials are managed in their own features; personal data (name, title, photo, contact details, social links) is managed only in [Profile](profile.md). This feature manages the page around them: section texts, order, home-page visibility, buttons, navbar, footer and page SEO.

## Capabilities

| Area | Editable fields |
|---|---|
| **Hero** | Greeting ("Hi, I'm"), description, typing words, primary button (label, link, icon, icon position), secondary button (label, link, icon, icon position). **Name, subtitle/job title and photo come from [Profile](profile.md)** (shown read-only here with an "Edit in Profile" link) |
| **Buttons (any section)** | Label, link, icon (Iconify picker, optional), icon position (left / right), variant (primary / secondary). Colors and shape come from [Theme](theme.md) |
| **About** | Heading, rich-text body, image, stats (e.g. "3+ years", "20+ projects") |
| **Sections (home page)** | Show/hide **on the home page** and drag-and-drop order of: Hero, About, Skills, Services, Featured Projects, Experience, Education, Testimonials, Blog, Contact. Each section has a heading, subheading and visible flag |
| **Navbar** | Brand text / logo, menu items (label, link or section anchor, optional icon, open in new tab, order, visible) |
| **Section icons** | Optional icon next to each section heading (e.g. code icon for Skills) |
| **Footer** | Short text, copyright text, quick links (social icons come from Profile) |
| **Contact section** | Heading, availability text ("Open for freelance"), form success message (email / phone / location come from Profile) |
| **Page SEO** | Per page (home, about, projects, blog, contact): meta title, description, OG image |

## Two different "hide" switches

| Switch | Where | Effect |
|---|---|---|
| **Feature Toggle** (e.g. Projects inactive) | `/admin/settings/features` | Whole feature gone: home section, pages (404), menu links, public API |
| **Section visible** (eye icon) | `/admin/portal` | Only the home-page section is hidden; the feature's own pages (e.g. `/projects`) still work |

The section list always shows **why** a section is not displayed:
- 👁 crossed = "Hidden on home page" (click to show)
- 🔒 badge = "Feature inactive: enable it in Feature Toggles" (link), eye icon disabled

## Business Flow

**A. Admin edits portal content (Phase 2)**
```
Admin → /admin/portal → GET /api/admin/portal/sections
  → Left: section list (drag to reorder, eye icon to show/hide, 🔒 badge for inactive features)
  → Click a section → form for its fields (text in EN; KM tab in Phase 3, image picker, buttons)
  → Right: live preview iframe of the portal (dark/light switch)
  → Save draft  → PUT /api/admin/portal/sections/:key   (saved to draft_content, preview only)
  → Publish     → POST /api/admin/portal/publish         (draft → published)
  → RevalidateService clears cached portal pages → visitors see the changes
Reorder        → PATCH /api/admin/portal/sections/reorder
Navbar / footer → GET/PUT /api/admin/portal/navigation, /api/admin/portal/footer
```

**B. Visitor sees content**
```
Visitor opens home → SSR GET /api/public/portal?locale=en
  → Returns { navbar, footer, profile (name, title, photo, contacts, socials),
              sections: [visible sections of active features, in order, with content] }
  → Nuxt renders each section by key through SectionRenderer:
      hero → SectionHero, about → SectionAbout, skills → SectionSkills, ...
  → Section-specific data (projects, skills, ...) fetched from their own public endpoints
```

**C. Version history & rollback (Phase 3)**
```
Each publish stores a snapshot in portal_versions
Admin → /admin/portal/history → list (date, note)
  → Preview a version → Restore → becomes the new draft → Publish
```

## Business Rules

- Portal Content never stores name, job title, photo, email, phone, location or social links (single source: Profile).
- Hero and Contact sections cannot be deleted, only hidden; at least one section must be visible.
- A section is shown only if it is visible **and** its feature is active (see [Feature Toggles](feature-toggles.md)).
- Menu items and footer links that point to an inactive feature are hidden automatically.
- Section keys are fixed by the system (admin cannot create unknown section types); custom free-text sections can be added with key `custom-<n>`.
- Images must come from the [Media Library](media.md) (no external hot-linking).
- Draft changes are never visible to visitors until published.
- Text fields are translatable (`{ en, km }`, see [language.md](portal/language.md)) and sanitized server-side (rich text allows a safe HTML subset only).
- Seed data creates all default sections so the portal works on first run.
- Phase 3: keep the last 20 published versions; older ones are deleted automatically.

## Database

```
portal_sections (id, key UNIQUE, type, heading JSONB {en,km}, subheading JSONB {en,km},
                 content JSONB,             -- published content (fields depend on type; texts as {en,km})
                 draft_content JSONB NULL,  -- unpublished edits (Phase 2)
                 is_visible, sort_order, timestamps)
nav_items       (id, label JSONB {en,km}, href, icon NULL, target_blank, sort_order, is_visible)
page_seo        (id, page_key UNIQUE, meta_title JSONB, meta_description JSONB, og_image_id FK media)
portal_versions (id, snapshot JSONB, note, created_at)                       -- Phase 3
```

Hero `content` example (no name / title / photo: those come from Profile):
```json
{
  "greeting": { "en": "Hi, I'm" },
  "description": { "en": "I build scalable APIs, database design, and system architecture..." },
  "typingWords": [{ "en": "Backend Developer" }, { "en": "NestJS Developer" }, { "en": "Laravel Developer" }],
  "primaryButton":   { "label": { "en": "View Projects" }, "href": "/projects", "icon": "lucide:arrow-right", "iconPosition": "right" },
  "secondaryButton": { "label": { "en": "Contact Me" },    "href": "/contact",  "icon": "lucide:mail",        "iconPosition": "left" }
}
```

## API

```
GET   /api/public/portal?locale=             GET  /api/public/seo/:pageKey?locale=
GET   /api/admin/portal/sections             PUT  /api/admin/portal/sections/:key
PATCH /api/admin/portal/sections/reorder     POST /api/admin/portal/sections (custom)
POST  /api/admin/portal/publish
GET/PUT /api/admin/portal/navigation         GET/PUT /api/admin/portal/footer
GET/PUT /api/admin/portal/seo/:pageKey
GET   /api/admin/portal/versions             POST /api/admin/portal/versions/:id/restore   (Phase 3)
```

## Frontend

- Pages: `admin/portal/index.vue` (section list + editor + live preview), `navigation.vue`, `footer.vue`, `seo.vue`, `history.vue` (Phase 3)
- Components: `sections/SectionRenderer` + one component per section key, `AdminSectionList` (drag and drop, hidden-reason badges), `AdminSectionEditor`, `AdminPortalPreview`
