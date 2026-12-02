import { Controller, Headers, HttpCode, Module, NotFoundException, Post, Query } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { SkipThrottle } from '@nestjs/throttler';
import { z } from 'zod';
import { AppConfig } from '../../config/app-config.service.js';
import { safeEqual } from '../../common/utils/crypto.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { ContactModule } from '../contact/contact.module.js';
import { ContactService } from '../contact/contact.service.js';
import { PostsModule, PostsService } from '../posts/posts.module.js';
import { ProjectsModule } from '../projects/projects.module.js';
import { ProjectsService } from '../projects/projects.service.js';

const jobQuery = z.object({ job: z.enum(['publish', 'cleanup', 'retry-mail', 'all']).default('all') });

/**
 * Scheduled jobs, triggered by GitHub Actions (.github/workflows/backend-cron.yml) or Cloudflare Cron Triggers
 * (the backend sleeps when idle, so there is no in-process scheduler). Unknown without the secret: 404.
 */
@Public()
@SkipThrottle()
@Controller('internal')
export class InternalController {
  constructor(
    private readonly config: AppConfig,
    private readonly prisma: PrismaService,
    private readonly projects: ProjectsService,
    private readonly contact: ContactService,
    private readonly posts: PostsService,
  ) {}

  @Post('cron')
  @HttpCode(200)
  async cron(@Headers('x-cron-secret') secret: string | undefined, @Query({ schema: jobQuery }) { job }: z.infer<typeof jobQuery>) {
    const expected = this.config.get('CRON_SECRET');
    if (!expected || !secret || !safeEqual(secret, expected)) throw new NotFoundException();

    const result: Record<string, number> = {};
    if (job === 'publish' || job === 'all') result.published = (await this.projects.publishDue()) + (await this.posts.publishDue());
    if (job === 'retry-mail' || job === 'all') result.mailRetried = await this.contact.retryNotifications();
    if (job === 'cleanup' || job === 'all') {
      result.spamDeleted = await this.contact.purgeSpam();
      const now = new Date();
      result.tokensDeleted = (
        await this.prisma.refreshToken.deleteMany({
          where: { OR: [{ expiresAt: { lt: now } }, { revokedAt: { lt: new Date(Date.now() - 7 * 24 * 3600_000) } }] },
        })
      ).count;
    }
    return result;
  }
}

@Module({ imports: [ProjectsModule, ContactModule, PostsModule], controllers: [InternalController] })
export class InternalModule {}
