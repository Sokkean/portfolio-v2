/**
 * Gateway Worker for the backend (docs/architecture/deployment.md, "Cloudflare Containers").
 *
 * - `ApiContainer` runs the backend Docker image (NestJS on port 3001). One instance,
 *   asleep after `sleepAfter` without requests, started again on the next request.
 * - `fetch`: forwards every /api/* request to the container, with the visitor's real IP.
 * - `scheduled`: Cron Triggers call POST /api/internal/cron (the container has no
 *   in-process scheduler because it sleeps).
 */
import { Container, getContainer } from '@cloudflare/containers';

/** Plain settings (wrangler.jsonc `vars`) and secrets (`wrangler secret put`) the backend reads. */
const PASSED_TO_BACKEND = [
  // vars
  'NODE_ENV',
  'APP_URL',
  'STORAGE_DRIVER',
  'MEDIA_PUBLIC_URL',
  'R2_BUCKET',
  'GITHUB_STORAGE_REPO',
  'GITHUB_STORAGE_BRANCH',
  'MAIL_FROM',
  'CONTACT_AUTO_REPLY',
  'REFRESH_TOKEN_DAYS',
  'NUXT_REVALIDATE_URL',
  'UMAMI_API_URL',
  // secrets
  'DATABASE_URL',
  'JWT_ACCESS_SECRET',
  'ADMIN_NOTIFY_EMAIL',
  'R2_ACCOUNT_ID',
  'R2_ACCESS_KEY_ID',
  'R2_SECRET_ACCESS_KEY',
  'GITHUB_STORAGE_TOKEN',
  'RESEND_API_KEY',
  'TURNSTILE_SECRET_KEY',
  'REVALIDATE_SECRET',
  'CRON_SECRET',
  'UMAMI_API_TOKEN',
  'UMAMI_WEBSITE_ID',
] as const;

type BackendKey = (typeof PASSED_TO_BACKEND)[number];

export interface Env extends Partial<Record<BackendKey, string>> {
  API_CONTAINER: DurableObjectNamespace<ApiContainer>;
}

/** Only the keys that are set: an empty value means "not configured" for the backend. */
function backendEnv(env: Env): Record<string, string> {
  const vars: Record<string, string> = { PORT: '3001' };
  for (const key of PASSED_TO_BACKEND) {
    const value = env[key];
    if (typeof value === 'string' && value !== '') vars[key] = value;
  }
  return vars;
}

export class ApiContainer extends Container<Env> {
  defaultPort = 3001;
  /** Sleep after 10 minutes without requests (no cost while asleep; first request then waits a few seconds). */
  sleepAfter = '10m';

  constructor(ctx: ConstructorParameters<typeof Container<Env>>[0], env: Env) {
    super(ctx, env, { envVars: backendEnv(env) });
  }

  override onStart() {
    console.log('backend container started');
  }

  override onStop() {
    console.log('backend container stopped');
  }

  override onError(error: unknown) {
    console.error('backend container error', error);
    throw error;
  }
}

/** One shared instance (single admin, low traffic: keeps the in-memory throttler consistent). */
const backend = (env: Env) => getContainer(env.API_CONTAINER, 'api');

export default {
  async fetch(request, env): Promise<Response> {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) return new Response('Not found', { status: 404 });

    // The backend trusts one proxy hop (`trust proxy` 1): give it the visitor's real IP.
    const headers = new Headers(request.headers);
    const ip = request.headers.get('cf-connecting-ip');
    if (ip) headers.set('x-forwarded-for', ip);
    headers.set('x-forwarded-proto', url.protocol.replace(':', ''));
    headers.set('x-forwarded-host', url.host);

    return backend(env).fetch(new Request(request, { headers }));
  },

  async scheduled(controller, env, ctx): Promise<void> {
    if (!env.CRON_SECRET) {
      console.warn('CRON_SECRET is not set: scheduled jobs skipped');
      return;
    }
    // Hourly: scheduled publish + email retries. Daily (03:00 UTC): everything, incl. cleanup.
    const job = controller.cron === '0 3 * * *' ? 'all' : 'publish';
    const jobs = job === 'all' ? ['all'] : ['publish', 'retry-mail'];
    ctx.waitUntil(
      (async () => {
        for (const j of jobs) {
          const res = await backend(env).fetch(
            new Request(`http://backend/api/internal/cron?job=${j}`, { method: 'POST', headers: { 'x-cron-secret': env.CRON_SECRET! } }),
          );
          console.log(`cron ${j}: ${res.status} ${await res.text()}`);
        }
      })(),
    );
  },
} satisfies ExportedHandler<Env>;
