# Deployment & Operations (Docker + Cloudflare)

**Phase:** MVP (everything on this page is needed before launch)

## Overview

- **Docker** is used for local development (whole stack in one command) and to package the **backend** image.
- **Cloudflare** hosts the frontend, DNS and edge cache; the **backend** runs on **Render** (free) while the Cloudflare account is on the Free plan:

| Part | Runs on | Why |
|---|---|---|
| DNS, HTTPS, CDN, WAF, DDoS | Cloudflare (domain on Cloudflare) | Free, automatic SSL |
| **Frontend** (Nuxt 4 SSR portal + admin) | **Cloudflare Workers** (Nitro preset `cloudflare_module`, static files via Workers Assets) | Fast at the edge, near-zero cost |
| **Backend** (NestJS) | **Render** free web service running our backend Docker image (`render.yaml`). Alternative: **Cloudflare Containers** (needs Workers Paid) | Runs normal Node.js (Prisma, sharp, scrypt) which Workers alone cannot |
| **Database** (PostgreSQL) | **Neon** (serverless Postgres, region close to the container) | Cloudflare has no managed PostgreSQL; containers have no persistent disk |
| **Files** (images, CV) | **GitHub**: public repo `portfolio-media`, each upload is a commit; served by the **jsDelivr** CDN (`STORAGE_DRIVER=github`). Cloudflare R2 driver kept as an alternative | Free, versioned by git, no extra account |
| **Image resizing** | Cloudflare Images transformations via `@nuxt/image` `cloudflare` provider | No resize servers |
| **Cache** for SSR pages | Workers KV (Nitro cache storage) | Stale-while-revalidate at the edge |
| **Scheduled jobs** | **GitHub Actions** schedule (`backend-cron.yml`) calling `POST /api/internal/cron` (Cron Triggers on the gateway Worker with Containers) | The backend sleeps when idle, so in-process cron is not reliable |
| **Spam protection** | Cloudflare **Turnstile** on the contact form and admin login | Free, no puzzles for real users |
| Email | Resend | Cloudflare Email Routing only receives mail |
| Analytics | Umami Cloud | No server to host Umami |
| Errors | Sentry | |

Cloudflare Containers are generally available since April 2026 and need the Workers Paid plan ($5/month); on the Free plan `wrangler deploy` fails at `/containers/me`. Check current limits and prices before launch: <https://developers.cloudflare.com/containers/pricing/>.

## Request Routing (same domain)

```
https://yourdomain.com
  ├── /api/*   → Worker "portfolio-web" proxy → Render "portfolio-api" (NestJS)   [Containers: Worker "portfolio-v2" route → Container]
  └── /*       → Worker "portfolio-web" (Nuxt SSR + static assets)
https://cdn.jsdelivr.net/gh/<owner>/portfolio-media@main/<key> → files in the GitHub media repo (CDN)
```

- One origin for the browser, so the refresh-token cookie keeps `SameSite=Strict` and no CORS is needed.
- Nuxt SSR calls the API through a **Service Binding** (Worker → Worker, no public internet hop), configured in `frontend/wrangler.toml`.

## Repository Additions

```
my-portfolio/
├── docker-compose.yml            # local dev: postgres, backend, frontend (hot reload), mailpit
├── backend/
│   ├── Dockerfile                # multi-stage: build → node:22-slim runtime (used locally AND by Cloudflare Containers)
│   ├── .dockerignore             # excludes worker/, wrangler.jsonc, .wrangler from the image
│   ├── wrangler.jsonc            # gateway Worker + container config + cron triggers + route /api/*
│   └── worker/
│       ├── index.ts              # gateway: forwards requests to the container, handles cron → /api/internal/cron
│       ├── tsconfig.json         # Workers types (worker/ is excluded from the Nest tsconfig)
│       └── secrets.example.json  # template for wrangler secret bulk (real worker/secrets.json is git-ignored)
├── frontend/
│   ├── Dockerfile                # optional: run the Nuxt node build in Docker locally
│   └── wrangler.toml             # Worker "portfolio-web": assets, KV cache binding, service binding to API
└── .github/workflows/
    ├── ci.yml                    # lint, type-check, test, build (+ docker build of backend)
    ├── deploy.yml                # on main: deploy web (frontend Worker)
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

## Backend on Render (free plan, current)

The account is on the Cloudflare Workers **Free** plan, and Cloudflare Containers need Workers Paid. So the backend Docker image runs on **Render** (free web service). The frontend stays on Cloudflare Workers and forwards `/api/*` to Render, so the browser still sees one domain.

| File | What it does |
|---|---|
| `render.yaml` (repo root) | Blueprint: web service `portfolio-api`, `runtime: docker`, `rootDir: backend`, plan `free`, region `singapore`, health check `/api/health`, `autoDeployTrigger: checksPass`; env vars (`sync: false` = asked once in the dashboard, `JWT_ACCESS_SECRET` generated) |
| `.github/workflows/backend-migrate.yml` | `prisma migrate deploy` on Neon when `backend/prisma/**` changes on `main` (free plan has no pre-deploy command). Render waits for this check before deploying the commit |
| `.github/workflows/backend-cron.yml` | Hourly `publish` + `retry-mail`, daily 03:00 UTC `all`: `POST {API_URL}/api/internal/cron` with `x-cron-secret` (free plan has no cron jobs). Retries while a sleeping instance wakes up |
| `frontend/nuxt.config.ts` | With `NUXT_API_PROXY_TARGET` set at build time (e.g. `https://portfolio-api.onrender.com`), production proxies `/api/**` to the backend |

**Free plan limits:** the service sleeps after ~15 minutes without requests; the next request waits ~1 minute (portal pages are mostly served from the Nuxt cache). 750 instance hours per month (one always-on service fits). The disk is temporary: media go to the GitHub media repo.

### Deploy the backend on Render (step by step)

1. **Render:** sign in with GitHub → **New → Blueprint** → choose this repository. Render reads `render.yaml` and asks for every `sync: false` value: `DATABASE_URL` (Neon **pooled**), `APP_URL`, `GITHUB_STORAGE_TOKEN`, `CRON_SECRET` (any random 32+ characters), and the optional ones (leave empty if not used yet). Apply: the first build takes a few minutes.
2. **Media repo:** see step 2 of the Cloudflare guide below (public repo `portfolio-media` + fine-grained token).
3. **GitHub → Settings → Secrets and variables → Actions:** secrets `DATABASE_URL` (Neon, direct non-pooler string) and `CRON_SECRET` (same value as on Render); variable `API_URL` = the Render URL, e.g. `https://portfolio-api.onrender.com`.
4. **Cloudflare:** disconnect the Git build of Worker `portfolio-v2` (Settings → Build → Disconnect), or every push fails there.
5. Check: open `https://portfolio-api.onrender.com/api/health`.

Every deploy: push to `main` (changes under `backend/`). Render builds `backend/Dockerfile` and rolls out when the health check passes.

## Cloudflare Containers (backend, alternative: needs Workers Paid)

Kept ready for when the account moves to Workers Paid; then disconnect Render and reconnect the Cloudflare Git build.

Files in `backend/` (built; the deploy tools are devDependencies of the backend, no separate package):

| File | What it does |
|---|---|
| `wrangler.jsonc` | Worker `portfolio-api`: container `portfolio-api` built from `./Dockerfile` (last stage `runtime`), `instance_type: "basic"` (1/4 vCPU, 1 GiB), `max_instances: 1`; Durable Object binding `API_CONTAINER` + `exports` entry (`storage: "sqlite"`, `container: "portfolio-api"`); cron triggers; plain `vars` |
| `worker/index.ts` | `ApiContainer` (`@cloudflare/containers`): port 3001, `sleepAfter = "10m"`, passes vars + secrets to the container as environment variables. `fetch` forwards `/api/*` with the visitor IP (`x-forwarded-for` from `cf-connecting-ip`). `scheduled` calls `POST /api/internal/cron` with `x-cron-secret` |
| `worker/secrets.example.json` | Template for `pnpm cf:secrets` (= `wrangler secret bulk worker/secrets.json`; the real file is git-ignored) |
| `package.json` scripts | `cf:deploy` (wrangler deploy), `cf:secrets`, `cf:tail` (live logs), `cf:typecheck` (type-check `worker/`) |

**Cron triggers (UTC):** `0 * * * *` → `publish` + `retry-mail`; `0 3 * * *` → `all` (also cleanup). Hourly keeps cost low: the container may sleep between runs (a 5-minute cron would keep it awake all day).

**Rules for running in a container**
- The container's disk is temporary: files always go to the GitHub media repo (`STORAGE_DRIVER=github`) or R2, never to local disk.
- **GitHub media repo:** every file in it is public (also images of draft content), so never upload private files. Upload = 1 commit (thumbnail = a 2nd); a 409 conflict is retried. Keys are unique, so a new file shows on jsDelivr right away; a deleted file can stay on the CDN for up to 7 days. Uploads are capped at 5 MB (GitHub allows 100 MB, jsDelivr serves up to 20 MB per file). Keep the repo well under 1 GB.
- Do not rely on `@nestjs/schedule`; scheduled publish, spam cleanup and email retries run through `POST /api/internal/cron` (protected by `CRON_SECRET`, 404 without it).
- Login lockout is stored in the database; the in-memory throttler is fine with `max_instances = 1`.
- **Cold start:** after 10 minutes idle the container sleeps; the next API request waits a few seconds. Visitors are rarely affected because portal pages are served from the edge cache (KV).
- Database: Neon **pooled** connection string (`-pooler` host) in the `DATABASE_URL` secret.
- The image must run on `linux/amd64` (wrangler builds it for that platform). `wrangler deploy` needs Docker, so deploys run in GitHub Actions.

### Deploy the backend (step by step)

One-time setup:
1. **Cloudflare:** Workers Paid plan (Containers need it). Create an API token with *Workers Scripts: Edit*, *Containers: Edit* (and *Workers Routes: Edit* once a domain route is used). Note the Account ID.
2. **Media repo (GitHub):** create a **public** repository `portfolio-media` with a first commit (e.g. a README) on `main`. Create a fine-grained personal access token limited to that repo with *Contents: Read and write*; it goes into the `GITHUB_STORAGE_TOKEN` secret. Set `GITHUB_STORAGE_REPO` and `MEDIA_PUBLIC_URL` (`https://cdn.jsdelivr.net/gh/<owner>/portfolio-media@main`) in `wrangler.jsonc`.
3. **Edit `backend/wrangler.jsonc` `vars`:** replace `yourdomain.com` (APP_URL, MAIL_FROM, NUXT_REVALIDATE_URL). When the domain is on Cloudflare, uncomment `routes` (`yourdomain.com/api/*`).
4. **Worker secrets:** `cd backend && cp worker/secrets.example.json worker/secrets.json`, fill it in, then `pnpm wrangler login` and `pnpm cf:secrets`. Delete `worker/secrets.json` afterwards (it is git-ignored either way). Secrets stay on the Worker across deploys.
5. **GitHub → Settings → Secrets and variables → Actions:** secrets `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `DATABASE_URL` (Neon; the direct, non-pooler string is best for migrations); variable `API_URL` (optional, for the smoke test). Create the environment `production` (add required reviewers there for manual approval).
6. **Media files:** copy the local `backend/uploads/` folders (`2026-12/...`) into the root of the media repo with the same paths and push (the database stores keys, not URLs).

Every deploy: push to `main`. **Cloudflare Workers Builds** (Worker `portfolio-v2` connected to the GitHub repo: root directory `backend`, build command empty, deploy command `pnpm prisma migrate deploy && npx wrangler deploy`, build variable `DATABASE_URL`) installs with pnpm 10 (`packageManager` in `package.json`) and deploys. The deploy command runs `prisma migrate deploy` on Neon, then `wrangler deploy` (build image → push to Cloudflare registry → roll out). The build token needs the **Containers** permission, and the account the Workers Paid plan. Manual deploy from a machine with Docker: `pnpm prisma migrate deploy && pnpm cf:deploy` in `backend/`. The first deploy can take several minutes before the container answers.

Useful (in `backend/`): `pnpm cf:tail` (live logs), `pnpm wrangler containers list`, `pnpm wrangler containers images list`.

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
2. `pnpm cf:deploy` in `backend/` (builds the Docker image, pushes it to Cloudflare's registry, rolls out the container)
3. `nuxi build` + `wrangler deploy` in `frontend/`
4. Upload source maps to Sentry, tag the release
5. Smoke test: `GET /api/health` and `GET /` return 200

Secrets live in GitHub Actions secrets and `wrangler secret put` (never in the repository).

## Backups

- Nightly `backup.yml` (GitHub Actions schedule 03:00): `pg_dump` from Neon → gzip → upload to a **private** R2 bucket `portfolio-backups`.
- Keep 7 daily + 4 weekly + 6 monthly (R2 lifecycle rules + workflow cleanup).
- Media: the GitHub media repo keeps every version in git history (a deleted file can be restored from an earlier commit).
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
| Render (backend) | free web service | $0 |
| Cloudflare Workers (frontend + KV) | Free plan (Workers Paid ~$5 only if moving the backend to Containers) | $0 |
| Cloudflare R2 | free tier (10 GB) | $0 |
| Neon | free tier | $0 |
| Umami Cloud, Resend, Sentry | free tiers | $0 |
| Domain | | ~$10/year |

## Environment Variables (summary)

```
# backend (Render environment; with Containers: wrangler secrets)
DATABASE_URL (Neon pooled), JWT_ACCESS_SECRET, JWT_REFRESH_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD,
STORAGE_DRIVER=github, GITHUB_STORAGE_REPO, GITHUB_STORAGE_TOKEN, GITHUB_STORAGE_BRANCH, MEDIA_PUBLIC_URL,
(or STORAGE_DRIVER=r2 with R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET), RESEND_API_KEY, MAIL_FROM, ADMIN_NOTIFY_EMAIL, TURNSTILE_SECRET_KEY,
NUXT_REVALIDATE_URL, REVALIDATE_SECRET, CRON_SECRET, UMAMI_API_URL, UMAMI_API_TOKEN,
UMAMI_WEBSITE_ID, SENTRY_DSN
# frontend (Worker vars / secrets)
NUXT_PUBLIC_SITE_URL, NUXT_PUBLIC_MEDIA_URL, NUXT_PUBLIC_TURNSTILE_SITE_KEY, NUXT_PUBLIC_UMAMI_ID,
NUXT_PUBLIC_SENTRY_DSN, NUXT_REVALIDATE_SECRET
# local only
STORAGE_DRIVER=local, SMTP_HOST=mailpit
```

## Fallback

If Render or Cloudflare Containers ever don't fit (limits, cold starts), run the same backend Docker image on any small VPS and expose it through a **Cloudflare Tunnel** on `yourdomain.com/api/*`. Nothing else changes: frontend, R2, Neon and DNS stay on Cloudflare.
