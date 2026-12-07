# AGENTS.md

Guidance for AI coding agents working in this repository.

## Project

Personal portfolio with a public web portal and an admin panel.

- **Backend:** NestJS 12 + Prisma 7 + PostgreSQL + JWT (`backend/`)
- **Frontend:** Nuxt 4 + Tailwind CSS v4 (`frontend/`), public portal plus `/admin`

## Documentation

Read these before making changes:

- [docs/business-flow.md](docs/business-flow.md): overview with actors, the feature list, overall journeys, global rules, **delivery phases** and decisions.
- [docs/features/](docs/features/): **one file per feature** with its flows, rules, database tables, API endpoints and frontend pages. Read the file for the feature you are working on.
- [docs/features/portal/](docs/features/portal/README.md): web portal (visitor-facing) features such as navigation, glass design, animations, filter, SEO, language, error pages, accessibility and performance.
- [docs/architecture/backend.md](docs/architecture/backend.md): NestJS folder structure, conventions and libraries.
- [docs/architecture/frontend.md](docs/architecture/frontend.md): Nuxt 4 folder structure and conventions.
- [docs/architecture/reusable-code.md](docs/architecture/reusable-code.md): shared functions, services, composables and components that must be reused instead of duplicated.
- [docs/architecture/deployment.md](docs/architecture/deployment.md): hosting, Docker, CI, caching, storage, email, backups, monitoring, env vars.

The docs are the source of truth:
- If a change alters a flow, rule, endpoint or table, update that feature's doc in the same change.
- A new feature gets a new file copied from [docs/features/_template.md](docs/features/_template.md), plus a row in the feature table in `docs/business-flow.md`.
- **Respect the phases:** build only what belongs to the current phase (MVP first). Items marked Phase 2 / Phase 3 in a doc are not built earlier unless asked.

## Key Conventions

- **No duplicate code (DRY):** if logic is needed in two or more places, write it once as a reusable function, service, composable or component and call it everywhere. Before writing new code, look for an existing one in `backend/src/common/`, `frontend/app/composables/`, `frontend/app/utils/` and `frontend/app/components/ui|admin/`. If you find duplicated code, refactor it into one shared function in the same change. See [docs/architecture/reusable-code.md](docs/architecture/reusable-code.md).
- **Single source of truth:** each piece of data lives in one place (e.g. name, job title, photo, contacts and social links only in Profile; the hero reads them from there).

- **Repository layout:** monorepo with `backend/`, `frontend/` and `docs/`.
- **Backend:** feature modules in `src/modules/<feature>/`, each with a module, service, `dto/` and `entities/`. Public and admin routes use separate controllers (`*.public.controller.ts`, `*.admin.controller.ts`) that share one service.
- **Auth:** a **single admin account with email + password only (no 2FA, no roles or permissions)**; do not add 2FA, role or permission logic. A global `JwtAuthGuard` protects every route; public routes opt out with `@Public()`. See [docs/features/auth.md](docs/features/auth.md).
- **API routes:** `/api/public/*` (no auth), `/api/auth/*`, `/api/admin/*` (JWT required). In production the API is served on the same domain through the Nuxt `/api` proxy.
- **Responses:** success is `{ data, meta? }`, errors are `{ statusCode, message, error }`, and pagination uses `?page=&limit=`.
- **Translatable text:** visitor-facing text fields are stored as JSON `{ en, km? }` (English required). Public endpoints take `?locale=` and return plain strings; admin endpoints use the full object. UI labels come from `frontend/i18n/locales/en.json`. See [docs/features/portal/language.md](docs/features/portal/language.md).
- **Caching:** public pages are cached by Nuxt (`swr` route rules). After any admin write to public data, call `RevalidateService.paths([...])`. No other cache code.
- **Files and email:** only through `StorageService` (local in dev; a public GitHub repo served by jsDelivr in production) and `MailService` (Resend; Mailpit in dev).
- **Hosting (free plans only):** never add a service or config that needs a paid plan or a payment method (e.g. Cloudflare Containers, R2). Frontend runs on Cloudflare Workers Free (no Node-only APIs in Nuxt server code) and proxies `/api`; backend is a Docker image on Render free (`render.yaml`) and must stay **stateless** (no local files, no in-process cron: use `POST /api/internal/cron`, called by GitHub Actions). Database is Neon in production, Docker Postgres locally. Local dev: `docker compose up`. See [docs/architecture/deployment.md](docs/architecture/deployment.md).
- **Analytics:** Umami only (script on portal pages, `useTrack()` for events). Do not build custom tracking.
- **Frontend:** follow the Nuxt 4 `app/` directory convention. Components are grouped as `ui/`, `portal/`, `sections/` and `admin/`. The admin area is client-only (`ssr: false`); public pages use SSR with `useSeoMeta()`.
- **Theme:** colors are CSS variables mapped through Tailwind `@theme`; never hard-code hex colors in components. Midnight Blue / Dark is the default. On the portal, always use `UiButton` for buttons and `UiIcon` for icons.
- **Content:** public endpoints return only `PUBLISHED` content. Content uses soft delete (`deleted_at`).
- **Media:** images and files are referenced by `media_id`, never raw URLs.
- **Portal content:** never hard-code portal text, menu items or section order in the frontend. They come from `GET /api/public/portal` (seeded in MVP, edited in `/admin/portal` from Phase 2).
- **Feature toggles (Phase 2):** whole features can be inactive. Enforce on the backend with `@RequireFeature('<key>')` on public controllers, and on the frontend with `useFeatures().isActive()` and the `feature` route middleware. Admin routes are never blocked. Do not confuse with home-page section visibility in Portal Content. See [docs/features/feature-toggles.md](docs/features/feature-toggles.md).
- **Glass design:** build every glass surface with the shared `glass` utilities or `UiGlass`, keep text contrast WCAG AA, provide a solid fallback, and **never put `backdrop-filter` over the animated hero canvas** (use opaque glass color there). The admin panel does not use glass. See [docs/features/portal/glass-design.md](docs/features/portal/glass-design.md).
- **Click effect:** one global `PortalClickEffect` layer handles clicks anywhere; do not add per-component click animations (use `useRipple()` for press feedback).
- **Performance:** soft glows use the `glow` utility (never `filter: blur()` on large elements); the particle canvas stays at 1× resolution with a 30 fps idle cap; see "Performance Rules" in animations.md.
- **Animations:** use the `v-reveal` directive, the shared keyframes in `main.css` and the shared Portal* animation components; animate only `transform`/`opacity`; content must be visible without JavaScript; always respect `prefers-reduced-motion`. See [docs/features/portal/animations.md](docs/features/portal/animations.md).
- **File naming:** `kebab-case.type.ts` in the backend.
