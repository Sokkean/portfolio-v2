import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { AppConfig } from '../../config/app-config.service.js';

/** Cloudflare Turnstile check (contact form, admin login). Skipped when no secret is configured (local dev). */
@Injectable()
export class TurnstileService {
  private readonly logger = new Logger(TurnstileService.name);

  constructor(private readonly config: AppConfig) {}

  async assertHuman(token: string | undefined, ip: string): Promise<void> {
    const secret = this.config.get('TURNSTILE_SECRET_KEY');
    if (!secret) return;
    if (!token) throw new BadRequestException('Please complete the verification');
    try {
      const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method: 'POST',
        body: new URLSearchParams({ secret, response: token, remoteip: ip }),
        signal: AbortSignal.timeout(5000),
      });
      const body = (await res.json()) as { success: boolean };
      if (body.success) return;
    } catch (error) {
      this.logger.warn(`Turnstile verification failed: ${String(error)}`);
    }
    throw new BadRequestException('Verification failed, please try again');
  }
}
