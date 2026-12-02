import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  datasource: {
    // Optional here so `prisma generate` (postinstall, Docker and Cloudflare builds) works without a database.
    // Commands that connect (migrate, db seed, studio) still fail clearly when it is missing.
    url: process.env.DATABASE_URL,
  },
});
