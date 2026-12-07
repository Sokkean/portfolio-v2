# Deployment & Operations (free plans only)

**Phase:** MVP (everything on this page is needed before launch)

**Rule:** production uses **free plans only**. Do not add a service, driver or config that needs a paid plan or a payment method (for example Cloudflare Containers, which need Workers Paid, or Cloudflare R2).

## Overview

- **Docker** is used for local development (whole stack in one command) and to package the **backend** image.
- **Render** runs the backend image; **Cloudflare** (Free plan) hosts the frontend, DNS and edge cache:

| Part | Runs on | Why |
|---|---|---|
| DNS, HTTPS, CDN, WAF, DDoS | Cloudflare Free (domain on Cloudflare) | Free, automatic SSL |
| **Frontend** (Nuxt 4 SSR portal + admin) | **Cloudflare Workers** Free (Nitro preset `cloudflare_module`, static files via Workers Assets) | Fast at the edge, $0 |
| **Backend** (NestJS) | **Render** free web service running our backend Docker image (`render.yaml`) | Runs normal Node.js (Prisma, sharp, scrypt) which Workers alone cannot |
| **Database** (PostgreSQL) | **Neon** free (serverless Postgres, region close to the backend) | The backend has no persistent disk |
| **Files** (images, CV) | **GitHub**: public repo `portfolio-media`, each upload is a commit; served by the **jsDelivr** CDN (`STORAGE_DRIVER=github`) | Free, versioned by git, no extra account |
| **Image sizes** | Done once at upload by the backend (`sharp`: WebP 1920 px + 480 px thumbnail) | No image service needed |
| **Cache** for SSR pages | Workers KV (Nitro cache storage) | Stale-while-revalidate at the edge |
| **Scheduled jobs** | **GitHub Actions** schedule (`backend-cron.yml`) calling `POST /api/internal/cron` | The backend sleeps when idle, so in-process cron is not reliable |
| **Spam protection** | Cloudflare **Turnstile** on the contact form and admin login | Free, no puzzles for real users |
| Email | Resend (free tier) | Cloudflare Email Routing only receives mail |
| Analytics | Umami Cloud (free Hobby plan) | No server to host Umami |
| Errors | Sentry (free Developer plan) | |

## Request Routing (same domain)

```
https://yourdomain.com
  ├── /api/*   → Worker "portfolio-web" (Nuxt proxy) → Render "portfolio-api" (NestJS)
  └── /*       → Worker "portfolio-web" (Nuxt SSR + static assets)
https://cdn.jsdelivr.net/gh/<owner>/portfolio-media@main/<key> → files in the GitHub media repo (CDN)
```

- One origin for the browser, so the refresh-token cookie keeps `SameSite=Strict` and no CORS is needed.
- `frontend/nuxt.config.ts` proxies `/api/**` to `NUXT_API_PROXY_TARGET` (set at build time to the Render URL). Nuxt SSR calls the API directly through `runtimeConfig.apiBase` (`NUXT_API_BASE` at runtime).

## Repository Additions

```
my-portfolio/
├── docker-compose.yml            # local dev: postgres, backend, frontend (hot reload), mailpit
├── render.yaml                   # Render blueprint: backend web service (free plan)          [built]
├── backend/
│   ├── Dockerfile                # multi-stage: build → node:22-slim runtime (used locally AND on Render)
│   └── .dockerignore
├── frontend/
│   ├── Dockerfile                # optional: run the Nuxt node build in Docker locally
│   └── wrangler.toml             # Worker "portfolio-web": assets, KV cache binding
└── .github/workflows/
    ├── backend-migrate.yml       # prisma migrate deploy on Neon when backend/prisma changes  [built]
    ├── backend-cron.yml          # hourly / daily POST /api/internal/cron                     [built]
    ├── ci.yml                    # lint, type-check, test, build (+ docker build of backend)
    ├── deploy.yml                # on main: deploy web (frontend Worker)
    └── backup.yml                # nightly pg_dump of Neon → GitHub Actions artifact
```

## Docker (local development)

`docker compose up` starts the whole stack:

| Service | Image | Port | Notes |
|---|---|---|---|
| `postgres` | `postgres:17-alpine` | 5432 | volume `pgdata` |
| `backend` | `backend/Dockerfile` (target `dev`) | 3001 | source mounted, `nest start --watch`, runs `prisma migrate dev` + seed on first start |
| `frontend` | `node:22` | 3000 | `nuxt dev`, proxies `/api` to `backend:3001` |
| `mailpit` | `axllent/mailpit` | 8025 | catches emails locally (MailService uses SMTP in dev, Resend in prod) |

Storage in dev: `STORAGE_DRIVER=local` (`backend/uploads/`), or `github` against a test repo.

**Backend Dockerfile (summary)**
```
FROM node:22-slim AS deps       → pnpm install --frozen-lockfile
FROM deps AS build              → prisma generate, nest build
FROM node:22-slim AS runtime    → copy dist + node_modules (prod) + prisma, non-root user,
                                  EXPOSE 3001, HEALTHCHECK /api/health, CMD node dist/main.js
FROM deps AS dev                → for docker-compose (watch mode)
```
The same `runtime` image runs on Render, so what runs locally is what runs in production.

## Backend on Render (free plan)

| File | What it does |
|---|---|
| `render.yaml` (repo root) | Blueprint: web service `portfolio-api`, `runtime: docker`, `rootDir: backend`, plan `free`, region `singapore`, health check `/api/health`, `autoDeployTrigger: checksPass`; env vars (`sync: false` = asked once in the dashboard, `JWT_ACCESS_SECRET` generated) |
| `.github/workflows/backend-migrate.yml` | `prisma migrate deploy` on Neon when `backend/prisma/**` changes on `main` (free plan has no pre-deploy command). Render waits for this check before deploying the commit |
| `.github/workflows/backend-cron.yml` | Hourly `publish` + `retry-mail`, daily 03:00 UTC `all`: `POST {API_URL}/api/internal/cron` with `x-cron-secret` (free plan has no cron jobs). Retries while a sleeping instance wakes up |
| `frontend/nuxt.config.ts` | Proxies `/api/**` to `NUXT_API_PROXY_TARGET` (e.g. `https://portfolio-api.onrender.com`) |

**Free plan limits:** the service sleeps after ~15 minutes without requests; the next request waits ~1 minute (portal pages are mostly served from the Nuxt cache). 750 instance hours per month (one always-on service fits). GitHub pauses scheduled workflows after 60 days without commits (re-enable in the Actions tab).

**Rules for running on Render**
- The disk is temporary: files always go to the GitHub media repo (`STORAGE_DRIVER=github`), never to local disk.
- **GitHub media repo:** every file in it is public (also images of draft content), so never upload private files. Upload = 1 commit (thumbnail = a 2nd); a 409 conflict is retried. Keys are unique, so a new file shows on jsDelivr right away; a deleted file can stay on the CDN for up to 7 days. Uploads are capped at 5 MB (GitHub allows 100 MB, jsDelivr serves up to 20 MB per file). Keep the repo well under 1 GB.
- Do not rely on `@nestjs/schedule`; scheduled publish, spam cleanup and email retries run through `POST /api/internal/cron` (protected by `CRON_SECRET`, 404 without it).
- Login lockout is stored in the database; the in-memory throttler is fine with one instance.
- Database: Neon **pooled** connection string (`-pooler` host) in `DATABASE_URL`.

### Deploy the backend (step by step)

1. **Media repo (GitHub):** create a **public** repository `portfolio-media` with a first commit (e.g. a README) on `main`. Create a fine-grained personal access token limited to that repo with *Contents: Read and write* (it becomes `GITHUB_STORAGE_TOKEN`). `GITHUB_STORAGE_REPO` and `MEDIA_PUBLIC_URL` are set in `render.yaml`.
2. **Render:** sign in with GitHub → **New → Blueprint** → choose this repository. Render reads `render.yaml` and asks for every `sync: false` value: `DATABASE_URL` (Neon **pooled**), `APP_URL`, `GITHUB_STORAGE_TOKEN`, `CRON_SECRET` (any random 32+ characters), and the optional ones (leave empty if not used yet). Apply: the first build takes a few minutes.
3. **GitHub → Settings → Secrets and variables → Actions:** secrets `DATABASE_URL` (Neon, direct non-pooler string) and `CRON_SECRET` (same value as on Render); variable `API_URL` = the Render URL, e.g. `https://portfolio-api.onrender.com`.
4. **Media files:** copy the local `backend/uploads/` folders (`2026-12/...`) into the root of the media repo with the same paths and push (the database stores keys, not URLs).
5. Check: open `https://portfolio-api.onrender.com/api/health`.

Every deploy: push to `main` (changes under `backend/`). Render builds `backend/Dockerfile` and rolls out when the health check passes.

## Cloudflare Workers (frontend, Free plan)

- `nuxt.config.ts`: `nitro: { preset: 'cloudflare_module', storage: { cache: { driver: 'cloudflare-kv-binding', binding: 'CACHE' } } }`.
- `routeRules`: `'/api/**'` proxy to the backend, `'/': { swr: 3600 }`, `'/projects/**': { swr: 3600 }`, `'/admin/**': { ssr: false }`.
- `server/routes/_revalidate.post.ts`: the backend calls it after publishing; it deletes the affected keys from KV (`RevalidateService.paths([...])`).
- Images use the absolute URLs the API returns (jsDelivr), already resized at upload.
- Turnstile site key in runtime config; widget on the contact form and admin login (token verified by the backend).

## Database (Neon)

- Project in the region closest to the backend (AWS Singapore `ap-southeast-1`, Render region `singapore`).
- Branches: `main` (production), `dev` (staging / preview deploys).
- Migrations: `prisma migrate deploy` runs in `backend-migrate.yml`; Render waits for it before deploying.
- Neon point-in-time restore (within the free plan's history window) + our own nightly dumps (below).

## CI / CD (GitHub Actions)

`ci.yml` on every push and pull request:
1. pnpm install (cached)
2. Lint + type-check (backend `tsc`, frontend `nuxi typecheck`)
3. Tests (backend Vitest with a PostgreSQL service container, frontend Vitest)
4. Build frontend; `docker build` backend (`runtime` target)

Backend deploys are done by Render (above). `deploy.yml` on push to `main`:
1. `nuxi build` + `wrangler deploy` in `frontend/` (with `NUXT_API_PROXY_TARGET`)
2. Upload source maps to Sentry, tag the release
3. Smoke test: `GET /api/health` and `GET /` return 200

Secrets live in GitHub Actions secrets, the Render dashboard and `wrangler secret put` for the frontend Worker (never in the repository).

## Backups

- Nightly `backup.yml` (GitHub Actions schedule 03:00): `pg_dump` from Neon → gzip → encrypt (`age`, key in a GitHub secret) → upload as a workflow artifact (kept 90 days).
- Media: the GitHub media repo keeps every version in git history (a deleted file can be restored from an earlier commit).
- **Restore is tested** once before launch (restore a dump into a Neon branch) and documented in `README.md`.

## Monitoring & Errors

- Sentry for backend (`@sentry/nestjs`) and frontend (`@sentry/nuxt` / Cloudflare SDK), free plan.
- Render service logs (dashboard) and Cloudflare Workers Logs.
- Uptime check on `/` and `/api/health` (UptimeRobot or Better Stack free tier).
- Cloudflare WAF: the Free plan's rate-limit rule on `/api/auth/*` and `/api/public/contact` (in addition to the backend limits).

## Email

- Resend through `MailService.send(template, to, data)`; domain verified with DNS records added in Cloudflare (SPF, DKIM, DMARC).
- Local development: SMTP to Mailpit.
- If sending fails, the message is still saved; retries run from the cron job.

## Estimated Monthly Cost (low traffic)

| Service | Plan | Cost |
|---|---|---|
| Render (backend) | Free web service | $0 |
| Cloudflare (DNS, Workers, KV, Turnstile) | Free | $0 |
| Neon | Free | $0 |
| GitHub (repo, media repo, Actions) + jsDelivr | Free | $0 |
| Umami Cloud, Resend, Sentry | Free tiers | $0 |
| Domain | | ~$10/year |

## Environment Variables (summary)

```
# backend (Render environment, render.yaml)
DATABASE_URL (Neon pooled), JWT_ACCESS_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD,
STORAGE_DRIVER=github, GITHUB_STORAGE_REPO, GITHUB_STORAGE_TOKEN, GITHUB_STORAGE_BRANCH, MEDIA_PUBLIC_URL,
RESEND_API_KEY, MAIL_FROM, ADMIN_NOTIFY_EMAIL, TURNSTILE_SECRET_KEY,
NUXT_REVALIDATE_URL, REVALIDATE_SECRET, CRON_SECRET, UMAMI_API_URL, UMAMI_API_TOKEN,
UMAMI_WEBSITE_ID, SENTRY_DSN
# frontend (build env + Worker vars / secrets)
NUXT_API_PROXY_TARGET (build), NUXT_API_BASE, NUXT_PUBLIC_SITE_URL, NUXT_PUBLIC_TURNSTILE_SITE_KEY,
NUXT_PUBLIC_UMAMI_ID, NUXT_PUBLIC_SENTRY_DSN, NUXT_REVALIDATE_SECRET
# GitHub Actions
secrets DATABASE_URL (Neon direct), CRON_SECRET · variable API_URL
# local only
STORAGE_DRIVER=local, SMTP_HOST=mailpit
```

## Fallback

If Render ever doesn't fit (limits, cold starts), run the same backend Docker image on another free host (e.g. Koyeb) or a small VPS exposed through a free **Cloudflare Tunnel** on `yourdomain.com/api/*`. Nothing else changes: frontend, Neon, GitHub media and DNS stay where they are.
