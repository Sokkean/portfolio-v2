import { Injectable, Logger } from '@nestjs/common';
import { AppConfig } from '../../config/app-config.service.js';

/**
 * Tells Nuxt to drop cached pages after the admin changes public data
 * (docs/architecture/deployment.md, "Caching"). Fire-and-forget: a failure never
 * blocks the admin's save; the cache then refreshes on its own (swr).
 */
@Injectable()
export class RevalidateService {
  private readonly logger = new Logger(RevalidateService.name);

  constructor(private readonly config: AppConfig) {}

  paths(paths: string[]): void {
    const url = this.config.get('NUXT_REVALIDATE_URL');
    const secret = this.config.get('REVALIDATE_SECRET');
    if (!url || !secret) return;
    fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-revalidate-secret': secret },
      body: JSON.stringify({ paths }),
      signal: AbortSignal.timeout(5000),
    }).catch((error: unknown) => this.logger.warn(`Revalidation failed: ${String(error)}`));
  }

  /** Home page and every list/detail page: used after most content changes. */
  all(): void {
    this.paths(['/', '/about', '/projects', '/projects/**', '/contact']);
  }
}
