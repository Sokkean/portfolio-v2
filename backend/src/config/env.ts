import { z } from 'zod';

/** Every environment variable the backend reads, validated once at startup (docs/architecture/deployment.md). */
const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().default(3001),
  APP_URL: z.url().default('http://localhost:3002'),

  DATABASE_URL: z.string().min(1),

  JWT_ACCESS_SECRET: z.string().min(32, 'JWT_ACCESS_SECRET must be at least 32 characters'),
  REFRESH_TOKEN_DAYS: z.coerce.number().int().positive().default(7),

  ADMIN_EMAIL: z.email().optional(),
  ADMIN_PASSWORD: z.string().min(8).optional(),
  ADMIN_NOTIFY_EMAIL: z.email().optional(),

  STORAGE_DRIVER: z.enum(['local', 'r2', 'github']).default('local'),
  MEDIA_PUBLIC_URL: z.string().default('/api/uploads'),
  R2_ACCOUNT_ID: z.string().optional(),
  R2_ACCESS_KEY_ID: z.string().optional(),
  R2_SECRET_ACCESS_KEY: z.string().optional(),
  R2_BUCKET: z.string().optional(),
  GITHUB_STORAGE_REPO: z.string().regex(/^[\w.-]+\/[\w.-]+$/,'GITHUB_STORAGE_REPO must be owner/repo').optional(),
  GITHUB_STORAGE_TOKEN: z.string().optional(),
  GITHUB_STORAGE_BRANCH: z.string().default('main'),

  MAIL_FROM: z.string().default('Portfolio <no-reply@localhost>'),
  RESEND_API_KEY: z.string().optional(),
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().int().default(1025),
  CONTACT_AUTO_REPLY: z.stringbool().default(false),

  TURNSTILE_SECRET_KEY: z.string().optional(),

  NUXT_REVALIDATE_URL: z.string().optional(),
  REVALIDATE_SECRET: z.string().optional(),
  CRON_SECRET: z.string().min(16).optional(),

  UMAMI_API_URL: z.string().optional(),
  UMAMI_API_TOKEN: z.string().optional(),
  UMAMI_WEBSITE_ID: z.string().optional(),
});

export type Env = z.infer<typeof envSchema>;

export function validateEnv(raw: Record<string, unknown>): Env {
  // `KEY=` in .env means "not set", not an empty value.
  const cleaned = Object.fromEntries(Object.entries(raw).filter(([, v]) => v !== ''));
  const result = envSchema.safeParse(cleaned);
  if (!result.success) {
    const issues = result.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`).join('\n');
    throw new Error(`Invalid environment variables:\n${issues}`);
  }
  return result.data;
}
