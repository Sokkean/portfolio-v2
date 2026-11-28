# Deployment & Operations (Docker + Cloudflare)

**Phase:** MVP (everything on this page is needed before launch)

## Overview

- **Docker** is used for local development (whole stack in one command) and to package the **backend** image.
- **Cloudflare** hosts everything in production:

| Part | Runs on | Why |
|---|---|---|
| DNS, HTTPS, CDN, WAF, DDoS | Cloudflare (domain on Cloudflare) | Free, automatic SSL |
| **Frontend** (Nuxt 4 SSR portal + admin) | **Cloudflare Workers** (Nitro preset `cloudflare_module`, static files via Workers Assets) | Fast at the edge, near-zero cost |
| **Backend** (NestJS) | **Cloudflare Containers**: our backend Docker image, started by a small gateway Worker | Runs normal Node.js (Prisma, sharp, scrypt) which Workers alone cannot |
| **Database** (PostgreSQL) | **Neon** (serverless Postgres, region close to the container) | Cloudflare has no managed PostgreSQL; containers have no persistent disk |
| **Files** (images, CV) | **Cloudflare R2** (+ public bucket on a custom domain `media.yourdomain.com`) | Same account, free egress |
| **Image resizing** | Cloudflare Images transformations via `@nuxt/image` `cloudflare` provider | No resize servers |
| **Cache** for SSR pages | Workers KV (Nitro cache storage) | Stale-while-revalidate at the edge |
| **Scheduled jobs** | Cloudflare **Cron Triggers** on the gateway Worker | Container sleeps when idle, so in-process cron is not reliable |
| **Spam protection** | Cloudflare **Turnstile** on the contact form and admin login | Free, no puzzles for real users |
| Email | Resend | Cloudflare Email Routing only receives mail |
| Analytics | Umami Cloud | No server to host Umami |
| Errors | Sentry | |

Cloudflare Containers are generally available since April 2026 and need the Workers Paid plan ($5/month). Check current limits and prices before launch: <https://developers.cloudflare.com/containers/pricing/>.

## Request Routing (same domain)

```
https://yourdomain.com
  ├── /api/*   → Worker "portfolio-api" (route) → Container (NestJS :3001)
  └── /*       → Worker "portfolio-web" (Nuxt SSR + static assets)
https://media.yourdomain.com → R2 bucket (public, cached by Cloudflare)
```

- One origin for the browser, so the refresh-token cookie keeps `SameSite=Strict` and no CORS is needed.
- Nuxt SSR calls the API through a **Service Binding** (Worker → Worker, no public internet hop), configured in `frontend/wrangler.toml`.

## Repository Additions

```
my-portfolio/
├── docker-compose.yml            # local dev: postgres, backend, frontend (hot reload), mailpit
├── backend/
│   ├── Dockerfile                # multi-stage: build → node:22-slim runtime (used locally AND by Cloudflare Containers)
│   ├── .dockerignore
│   └── cloudflare/
│       ├── wrangler.toml         # gateway Worker + container config + cron triggers + route /api/*
│       └── src/index.ts          # gateway: forwards requests to the container, handles cron → /api/internal/cron
├── frontend/
│   ├── Dockerfile                # optional: run the Nuxt node build in Docker locally
│   └── wrangler.toml             # Worker "portfolio-web": assets, KV cache binding, service binding to API
└── .github/workflows/
    ├── ci.yml                    # lint, type-check, test, build (+ docker build of backend)
    ├── deploy.yml                # on main: migrate DB → deploy API (container) → deploy web
    └── backup.yml                # nightly pg_dump of Neon → R2
```

## Docker (local development)

`docker compose up` starts the whole stack:

| Service | Image | Port | Notes |
|---|---|---|---|
| `postgres` | `postgres:17-alpine` | 5432 | volume `pgdata` |
| `backend` | `backend/Dockerfile` (target `dev`) | 3001 | source mounted, `nest start --watch`, runs `prisma migrate dev` + seed on first start |
| `frontend` | `node:22` | 3000 | `nuxt dev`, proxies `/api` to `backend:3001` |
| `mailpit` | `axllent/mailpit` | 8025 | catches emails locally (MailService uses SMTP in dev, Resend in prod) |

Storage in dev: `STORAGE_DRIVER=local` (`backend/uploads/`), or `r2` against a dev bucket.

**Backend Dockerfile (summary)**
```
FROM node:22-slim AS deps       → pnpm install --frozen-lockfile
FROM deps AS build              → prisma generate, nest build
FROM node:22-slim AS runtime    → copy dist + node_modules (prod) + prisma, non-root user,
                                  EXPOSE 3001, HEALTHCHECK /api/health, CMD node dist/main.js
FROM deps AS dev                → for docker-compose (watch mode)
```
The same `runtime` image is deployed to Cloudflare Containers, so what runs locally is what runs in production.

## Cloudflare Containers (backend)

`backend/cloudflare/wrangler.toml` (summary):
```toml
name = "portfolio-api"
main = "src/index.ts"
routes = [{ pattern = "yourdomain.com/api/*", zone_name = "yourdomain.com" }]

[[containers]]
class_name = "ApiContainer"
image = "../Dockerfile"          # wrangler builds and pushes the image on deploy
instance_type = "basic"          # small instance is enough for a portfolio
max_instances = 1                # single admin, low traffic; keeps state simple

[triggers]
crons = ["*/5 * * * *", "0 3 * * *"]   # scheduled publish every 5 min, daily cleanup
```

Gateway Worker (`src/index.ts`): forwards every `/api/*` request to the `ApiContainer` instance (default port 3001, `sleepAfter = "15m"`), passes secrets as environment variables, and on a cron event calls `POST /api/internal/cron?job=...` with a secret header.

**Rules for running in a container**
- The container's disk is temporary: files always go to R2 (`STORAGE_DRIVER=r2` in production).
- Do not rely on `@nestjs/schedule`; scheduled publish, spam cleanup and email retries run through `POST /api/internal/cron` (protected by `CRON_SECRET`, not reachable without it).
- Login lockout and rate-limit counters that must survive restarts are stored in the database (lockout already is); the in-memory throttler is acceptable with `max_instances = 1`.
- **Cold start:** after 15 minutes idle the container sleeps; the next API request waits a few seconds. Visitors are rarely affected because portal pages are served from the edge cache (KV). The admin may see a short delay on the first request. The `*/5` cron keeps it warm during the day if needed (small extra cost).
- Database connection: Neon **pooled** connection string (`-pooler` host) with `connection_limit=5`.

## Cloudflare Workers (frontend)

- `nuxt.config.ts`: `nitro: { preset: 'cloudflare_module', storage: { cache: { driver: 'cloudflare-kv-binding', binding: 'CACHE' } } }`.
- `routeRules`: `'/': { swr: 3600 }`, `'/projects/**': { swr: 3600 }`, `'/admin/**': { ssr: false }`.
- `server/routes/_revalidate.post.ts`: the backend calls it after publishing; it deletes the affected keys from KV (`RevalidateService.paths([...])`).
- `@nuxt/image`: provider `cloudflare` with base URL `https://media.yourdomain.com`.
- Turnstile site key in runtime config; widget on the contact form and admin login (token verified by the backend).

## Database (Neon)

- Project in the region closest to where the container runs (e.g. AWS Singapore `ap-southeast-1` for Cambodia).
- Branches: `main` (production), `dev` (staging / preview deploys).
- Migrations: `prisma migrate deploy` runs in the deploy workflow **before** the new container is deployed.
- Neon point-in-time restore (within the plan's history window) + our own nightly dumps (below).

## CI / CD (GitHub Actions)

`ci.yml` on every push and pull request:
1. pnpm install (cached)
2. Lint + type-check (backend `tsc`, frontend `nuxi typecheck`)
3. Tests (backend Jest with a PostgreSQL service container, frontend Vitest)
4. Build frontend; `docker build` backend (`runtime` target)

`deploy.yml` on push to `main` (with manual approval):
1. `prisma migrate deploy` against Neon `main`
2. `wrangler deploy` in `backend/cloudflare/` (builds the Docker image, pushes it to Cloudflare's registry, rolls out the container)
3. `nuxi build` + `wrangler deploy` in `frontend/`
4. Upload source maps to Sentry, tag the release
5. Smoke test: `GET /api/health` and `GET /` return 200

Secrets live in GitHub Actions secrets and `wrangler secret put` (never in the repository).

## Backups

- Nightly `backup.yml` (GitHub Actions schedule 03:00): `pg_dump` from Neon → gzip → upload to a **private** R2 bucket `portfolio-backups`.
- Keep 7 daily + 4 weekly + 6 monthly (R2 lifecycle rules + workflow cleanup).
- Media bucket: R2 object versioning on.
- **Restore is tested** once before launch (restore a dump into a Neon branch) and documented in `README.md`.

## Monitoring & Errors

- Sentry for backend (`@sentry/nestjs`) and frontend (`@sentry/nuxt` / Cloudflare SDK).
- Cloudflare Workers Logs and container logs (dashboard / `wrangler tail`).
- Uptime check on `/` and `/api/health` (UptimeRobot or Better Stack free tier).
- Cloudflare WAF: rate-limit rule on `/api/auth/*` and `/api/public/contact` (in addition to the backend limits).

## Email

- Resend through `MailService.send(template, to, data)`; domain verified with DNS records added in Cloudflare (SPF, DKIM, DMARC).
- Local development: SMTP to Mailpit.
- If sending fails, the message is still saved; retries run from the cron job.

## Estimated Monthly Cost (low traffic)

| Service | Plan | Cost |
|---|---|---|
| Cloudflare Workers Paid (Workers + Containers + KV) | includes container CPU/memory allowance | ~$5 |
| Cloudflare R2 | free tier (10 GB) | $0 |
| Neon | free tier | $0 |
| Umami Cloud, Resend, Sentry | free tiers | $0 |
| Domain | | ~$10/year |

## Environment Variables (summary)

```
# backend (container, set via wrangler secrets)
DATABASE_URL (Neon pooled), JWT_ACCESS_SECRET, JWT_REFRESH_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD,
STORAGE_DRIVER=r2, R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY,
R2_BUCKET, R2_PUBLIC_URL, RESEND_API_KEY, MAIL_FROM, ADMIN_NOTIFY_EMAIL, TURNSTILE_SECRET_KEY,
NUXT_REVALIDATE_URL, REVALIDATE_SECRET, CRON_SECRET, UMAMI_API_URL, UMAMI_API_TOKEN,
UMAMI_WEBSITE_ID, SENTRY_DSN
# frontend (Worker vars / secrets)
NUXT_PUBLIC_SITE_URL, NUXT_PUBLIC_MEDIA_URL, NUXT_PUBLIC_TURNSTILE_SITE_KEY, NUXT_PUBLIC_UMAMI_ID,
NUXT_PUBLIC_SENTRY_DSN, NUXT_REVALIDATE_SECRET
# local only
STORAGE_DRIVER=local, SMTP_HOST=mailpit
```

## Fallback

If Cloudflare Containers ever don't fit (limits, cold starts), run the same backend Docker image on any small VPS and expose it through a **Cloudflare Tunnel** on `yourdomain.com/api/*`. Nothing else changes: frontend, R2, Neon and DNS stay on Cloudflare.
