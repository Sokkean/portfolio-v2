# Backend image: `dev` for docker compose, `runtime` for Cloudflare Containers (docs/architecture/deployment.md)
FROM node:22-slim AS base
# pnpm 10 pinned (the lockfile is pnpm 10); no download prompt in CI
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN corepack enable && corepack prepare pnpm@10 --activate && apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
WORKDIR /app
# prisma.config.ts reads DATABASE_URL even for `prisma generate`: placeholder for build stages only
# (the runtime stage below starts fresh and gets the real value from the container env).
ENV DATABASE_URL=postgresql://build:build@localhost:5432/build

FROM base AS deps
COPY package.json pnpm-lock.yaml ./
COPY prisma ./prisma
COPY prisma.config.ts ./
RUN pnpm install --frozen-lockfile

FROM deps AS dev
COPY . .
EXPOSE 3001
# Apply migrations and seed on start, then watch for changes
CMD ["sh", "-c", "pnpm prisma migrate deploy && pnpm db:seed && pnpm start:dev"]

FROM deps AS build
COPY . .
RUN pnpm prisma generate && pnpm build && pnpm prune --prod --ignore-scripts

FROM node:22-slim AS runtime
ENV NODE_ENV=production
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
COPY --from=build --chown=node:node /app/package.json ./
USER node
EXPOSE 3001
HEALTHCHECK --interval=30s --timeout=5s CMD node -e "fetch('http://localhost:3001/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "dist/main.js"]
