# AGENTS.md (backend)

Project-wide rules are in [../AGENTS.md](../AGENTS.md) and the docs in [../docs/](../docs/). This file adds what is specific to the NestJS app.

## NestJS 12 specifics

- This app uses NestJS 12, likely newer than what you know. Docs index: https://docs.nestjs.com/llms.txt (one markdown page per chapter). Official skills are in `.agents/skills/nestjs*`.
- **ESM only:** relative imports end in `.js`, there is no `__dirname` (use `import.meta.dirname`), tests run on Vitest (`vi.fn()`).
- Never `import type` a class you inject (DI reads constructor types at run time).
- Validation: Zod schemas with `@Body({ schema })`, `@Query({ schema })`, `@Param('id', { schema })` and the global `StandardSchemaValidationPipe`.
- Auth: `@nestjs/authentication` provides the global guard, `@Public()`, `@CurrentUser()`, `PasswordHasher` and access tokens (`TokenService`). Refresh tokens are ours (`src/modules/auth/`), stored in the database.
- `@Post()` that creates nothing needs `@HttpCode(200)`.

## Prisma 7

- Schema: `prisma/schema.prisma`; config: `prisma.config.ts`; client generated to `src/generated/prisma` (ESM, import from `../generated/prisma/client.js`).
- One client: `PrismaService` (driver adapter `@prisma/adapter-pg`).
- Commands: `pnpm db:migrate` (new migration), `pnpm db:deploy`, `pnpm db:seed`, `pnpm db:studio`.
- Missing rows (P2025) → 404 and unique/foreign-key violations (P2002/P2003) → 409 are mapped by `PrismaExceptionFilter`: update/delete directly, don't "find first".

## Commands

`pnpm start:dev` · `pnpm build` · `pnpm test` · `pnpm lint` · `pnpm cli reset-password <new>`

Package manager: pnpm (`npx pnpm@10 …` if pnpm is not installed globally; npm 10.9 fails on this dependency tree).
