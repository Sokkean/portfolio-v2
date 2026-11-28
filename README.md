# Portfolio

Personal portfolio with a public web portal and an admin panel.

- **backend/**: NestJS 12 + Prisma 7 + PostgreSQL + JWT (single admin)
- **frontend/**: Nuxt 4 + Tailwind CSS 4 (portal + `/admin`)
- **docs/**: business flow, one file per feature, architecture ([docs/business-flow.md](docs/business-flow.md))

## Run locally

Requirements: Node.js 22, pnpm (or `npx pnpm@10`), PostgreSQL 16+ (installed locally **or** via Docker).

### Option A: without Docker (local PostgreSQL)

```bash
# 1. Backend
cd backend
cp .env.example .env            # set DATABASE_URL (your postgres password), secrets, ADMIN_EMAIL / ADMIN_PASSWORD
pnpm install
pnpm db:migrate                 # creates the database and tables
pnpm db:seed                    # admin, profile, sample content, portal texts
pnpm start:dev                  # http://localhost:3001/api

# 2. Frontend (new terminal)
cd frontend
cp .env.example .env            # NUXT_REVALIDATE_SECRET = backend REVALIDATE_SECRET
pnpm install
pnpm dev                        # http://localhost:3002
```

### Option B: Docker

```bash
cp backend/.env.example backend/.env   # fill in secrets
docker compose up                       # postgres, mailpit, backend, frontend
```

Emails are caught by Mailpit at http://localhost:8025.

## First sign-in

1. Open http://localhost:3002/admin and sign in with `ADMIN_EMAIL` / `ADMIN_PASSWORD` from `backend/.env`.
2. Change the password in **Account**, then edit your profile, photo, CV, skills, experience and projects.

Forgot the password or locked out? On the server: `cd backend && pnpm cli reset-password <new-password>`.

## Useful commands

| Where | Command | What |
|---|---|---|
| backend | `pnpm db:studio` | Browse the database |
| backend | `pnpm db:migrate` | Create a migration after changing `schema.prisma` |
| backend | `pnpm build` | Production build |
| frontend | `pnpm build` | Production build |
| frontend | `pnpm typecheck` | Type-check |

Deployment to Cloudflare: [docs/architecture/deployment.md](docs/architecture/deployment.md).
