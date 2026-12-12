# Portfolio API

NestJS 12 + Prisma 7 + PostgreSQL backend for the portfolio (public API, auth, admin API).
Project docs: `docs/` in the monorepo (business flow, features, architecture, deployment).

## Setup

```bash
cp .env.example .env          # fill in DATABASE_URL, JWT_ACCESS_SECRET, ...
pnpm install                  # also runs `prisma generate`
pnpm db:deploy                # apply migrations
pnpm db:seed                  # first admin + starter content
pnpm start:dev                # http://localhost:3001/api
```

Package manager: pnpm 10 (`npx pnpm@10 …` if it is not installed globally).

## Commands

| Command | What it does |
|---|---|
| `pnpm start:dev` | Dev server with watch |
| `pnpm build` / `pnpm start:prod` | Production build / run `dist/main` |
| `pnpm test` / `pnpm test:cov` | Unit tests (Vitest) / with coverage |
| `pnpm lint` / `pnpm format` | oxlint (type-aware) / Prettier |
| `pnpm db:migrate` | Create a new migration (dev) |
| `pnpm db:deploy` | Apply migrations |
| `pnpm db:seed` / `pnpm db:studio` | Seed data / Prisma Studio |
| `pnpm cli reset-password <new>` | Reset the admin password |

## Routes

- `/api/public/*`: no auth, published content only
- `/api/auth/*`: login, refresh, logout
- `/api/admin/*`: JWT required
- `/api/internal/cron`: scheduled jobs (header `x-cron-secret`)
- `/api/health`: health check

## Deployment

Docker image (`Dockerfile`, target `runtime`), stateless. Database on Neon, files in a public GitHub repo
served by jsDelivr (`STORAGE_DRIVER=github`), scheduled jobs and migrations via GitHub Actions.
