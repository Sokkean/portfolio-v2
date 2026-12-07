# Portfolio System: Business Flow (Overview)

**Stack:** Backend: NestJS 12 + Prisma 7 + PostgreSQL + JWT · Frontend: Nuxt 4 (public portal + `/admin`) + Tailwind CSS v4

This is the entry point. Each feature has its own file in [features/](features/); the code structure and operations are in [architecture/](architecture/).

## Repository Layout (monorepo)

```
my-portfolio/
├── backend/            # NestJS API (Docker image → Render) → http://localhost:3001/api
├── frontend/           # Nuxt 4 app (→ Cloudflare Workers) → http://localhost:3002
├── docs/
│   ├── business-flow.md        # this overview
│   ├── features/               # one file per feature
│   │   └── portal/             # web portal (visitor-facing) features
│   └── architecture/           # backend.md, frontend.md, reusable-code.md, deployment.md
├── docker-compose.yml          # local dev: postgres, backend, frontend, mailpit
├── render.yaml                 # backend on Render (free plan)
├── .github/workflows/          # backend-migrate.yml, backend-cron.yml (built); ci.yml, deploy.yml (frontend), backup.yml
├── AGENTS.md
├── CLAUDE.md
└── README.md
```

---

## 1. Actors

| Actor | Description | Access |
|---|---|---|
| **Visitor** | Anyone browsing the portfolio | Read published content of active features, send contact message, download CV |
| **Admin** (Owner) | The portfolio owner, the **only** admin account (email + password) | Everything in the admin panel |

There are no roles or permissions: one admin account, full access.

---

## 2. Features

| Feature | Public Portal | Admin | Phase | Doc |
|---|---|---|---|---|
| **Auth (single admin)** | — | Login, refresh, logout, account, password | MVP | [auth.md](features/auth.md) |
| **Profile & CV** | Name, title, photo (single source for the hero), social links, CV download | Edit profile, upload CV, social links | MVP | [profile.md](features/profile.md) |
| **Skills** | Skills grouped by category | CRUD, reorder | MVP | [skills.md](features/skills.md) |
| **Experience** | Job timeline | CRUD, reorder | MVP | [experience.md](features/experience.md) |
| **Projects** | List, filter, detail, gallery | CRUD, gallery, tags, featured, status | MVP | [projects.md](features/projects.md) |
| **Contact & Inbox** | Contact form | Inbox + **email notification** for each new message | MVP | [contact.md](features/contact.md) |
| **Media (basic upload)** | — | Upload images and CV | MVP (library UI in Phase 2) | [media.md](features/media.md) |
| **Dashboard & Analytics** | Umami tracking script | Totals, unread messages; visitor stats from Umami | MVP | [dashboard-analytics.md](features/dashboard-analytics.md) |
| **Theme (Dark / Light)** | Midnight Blue, toggle, particle network | MVP: fixed Midnight Blue · Phase 2: presets, primary color, glass/animations on-off · Phase 3: fine-tuning | MVP / 2 / 3 | [theme.md](features/theme.md) |
| **Education & Certificates** | List | CRUD | Phase 2 | [education.md](features/education.md) |
| **Portal Content** | Hero texts, sections, navbar, footer, page SEO | Edit, order sections, draft → publish | Phase 2 | [portal-content.md](features/portal-content.md) |
| **Feature Toggles** | Only active features are shown (focused by default) | `/admin/features`: switch whole features on/off | MVP | [feature-toggles.md](features/feature-toggles.md) |
| **Site Settings** | — | General, default SEO, integrations, maintenance | Phase 2 | [settings.md](features/settings.md) |
| **Services** | Services list | CRUD, reorder | Phase 2 | [services.md](features/services.md) |
| **Testimonials** | Carousel | CRUD, approve | Phase 2 | [testimonials.md](features/testimonials.md) |
| **Blog** | List, detail, tags | CRUD, Markdown, schedule | Phase 3 (inactive by default) | [blog.md](features/blog.md) |

### Web Portal Features

Visitor-facing behavior of the public site. Details: [features/portal/](features/portal/README.md).

| Feature | What visitors get | Phase | Doc |
|---|---|---|---|
| **Intro screen** | Only the name first; click to enter (every home page load) | Built | [intro.md](features/portal/intro.md) |
| **Theme** | Dark / Light toggle, Midnight Blue design; presets later | MVP / Phase 2 | [theme.md](features/theme.md) |
| **Hero Particle Network** | Animated dots-and-lines background in the hero | MVP | [animations.md](features/portal/animations.md) |
| **Glass Design** | Frosted navbar, cards, buttons, modals (performance-safe over the hero) | MVP | [glass-design.md](features/portal/glass-design.md) |
| **Navigation & Layout** | Floating navbar, mobile menu, active section, back-to-top | MVP | [navigation-layout.md](features/portal/navigation-layout.md) |
| **Animations** | Hero entrance, typing effect, scroll reveal, hover, click effect (Ripple / Connect) | MVP (basic) / Phase 2 | [animations.md](features/portal/animations.md) |
| **SEO & Sharing** | Meta, OG images, sitemap, structured data; share buttons later | MVP / Phase 2 | [seo-sharing.md](features/portal/seo-sharing.md) |
| **Error & Maintenance Pages** | 404, 500, maintenance | MVP | [error-pages.md](features/portal/error-pages.md) |
| **Accessibility & Performance** | Responsive, keyboard, reduced motion, fast loading | MVP | [accessibility-performance.md](features/portal/accessibility-performance.md) |
| **Filter / Search** | Instant in-browser filter on Projects (and Blog) | Phase 2 | [search.md](features/portal/search.md) |
| **Language Switcher** | English / Khmer (data ready from MVP) | Phase 3 | [language.md](features/portal/language.md) |

To add a feature: copy [features/_template.md](features/_template.md), fill it in (put visitor-only features in `features/portal/`), and add a row to the matching table.

---

## 3. Visitor Journey (overall)

```
Visitor opens site (page served from Nuxt cache, refreshed when admin publishes)
  → Home: Hero (particle network) → About → Skills → Featured Projects → Experience → Contact
      (+ Education, Services, Testimonials, Blog when added and active)
  → Opens a project → /projects/:slug  (visit counted by Umami)
  → Downloads CV                       (download counted)
  → Toggles dark / light               (remembered in cookie)
  → Sends a contact message            (admin gets an email + inbox entry)
```

## 4. Admin Journey (overall)

```
/admin/login → email + password → Dashboard (totals, unread messages, visitor stats)
  → Manage content: Profile, Skills, Experience, Projects (later: Education, Services, Testimonials, Blog)
  → Handle Inbox messages (also notified by email)
  → Phase 2: Portal Content (texts, section order) → Publish · Feature Toggles · Theme presets
  → Logout
```

---

## 5. Global Business Rules

1. Visitors only see published content; admins see everything.
2. Content lifecycle: `DRAFT → PUBLISHED / SCHEDULED → ARCHIVED`, with soft delete and restore.
3. Slugs are unique per resource; old slugs redirect.
4. One admin account (email + password, no 2FA); admin endpoints only require a valid JWT (no roles or permissions).
5. Images and files are stored through one `StorageService` (local disk in dev, a public GitHub repository in production) and referenced by `media_id`.
6. **Single source of truth:** each piece of data lives in one place (e.g. name and photo only in Profile; the hero reads them from there).
7. **Two different "hide" switches:** Feature Toggles hide a whole feature (pages + API, 404). Portal Content only orders and shows/hides sections on the home page. The admin always shows *why* something is hidden.
8. Portal content changes are drafts until published.
9. Public forms are rate-limited and spam-protected.
10. **Translatable text fields are stored as `{ "en": "...", "km": "..." }` from day one** (English required, Khmer optional) so the language switcher can be added later without changing the database.
11. Public pages are cached by Nuxt (stale-while-revalidate); the backend triggers a revalidation when the admin publishes or saves public data.
12. Site and API run on the same domain (the Nuxt Worker serves the site and proxies `/api/*` to the backend on Render) so cookies and CORS stay simple.
13. Visitor analytics are handled by Umami (cookie-less, privacy-friendly); no custom tracking code.

---

## 6. Delivery Phases

> **Status (built):** MVP + Phase 2 are implemented: Education, Services, Testimonials, Blog, Media library, Portal Content editor, Feature Toggles, Settings (theme presets, accent color, particles, effects, default SEO), projects/blog filter and share buttons. **Not built yet:** language switcher (EN/KH; data is already stored per language), portal-content drafts and version history, per-button/per-icon theme fine-tuning.

| Phase | Scope |
|---|---|
| **MVP** (launch fast) | Auth (email + password) · Profile & CV · Skills · Experience · Projects · Contact with email notification · basic media upload · small dashboard + Umami · Midnight Blue theme with Dark/Light · hero particle network · glass design · basic animations (hero entrance, typing, scroll reveal, hover, Ripple click) · navigation & layout · SEO · error pages · accessibility & performance · Docker (local stack + backend image), deploy to Cloudflare, CI, backups, Sentry. Portal texts come from the seed file. |
| **Phase 2** | Portal Content editor · Feature Toggles · Theme presets + primary color + glass/animation on-off · Media library UI · Site settings · Education · Services · Testimonials · Projects filter · Share buttons · "Connect" click effect · page transitions |
| **Phase 3** | Blog · Language switcher (EN / KH) · theme fine-tuning (per-button / per-icon colors, glass sliders, animation levels and speed) · extra click effects · portal content version history |

---

## 7. Decisions

- [x] ORM: Prisma
- [x] Repo layout: monorepo (`/backend` + `/frontend`)
- [x] Single admin account, no roles, no 2FA (password only)
- [x] Blog: Phase 3, inactive by default
- [x] File storage: local disk in dev, a public GitHub repository (`STORAGE_DRIVER=github`, served by jsDelivr) in production, behind one `StorageService`
- [x] Database: PostgreSQL in Docker locally, Neon (serverless Postgres) in production
- [x] Language: bilingual-ready data model from MVP (`{ en, km }` JSON fields); English only on the site until Phase 3
- [x] Analytics: Umami Cloud
- [x] Email: Resend (transactional email API)
- [x] Hosting: **Cloudflare**: Nuxt on Workers, NestJS Docker image on Render; **free plans only** (no paid services such as Cloudflare Containers or R2), KV cache, Turnstile; scheduled jobs via GitHub Actions; Docker for local development (see [deployment.md](architecture/deployment.md))
