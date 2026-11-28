import { Controller, Get, Injectable, Logger, Module, Query } from '@nestjs/common';
import { z } from 'zod';
import { ContentStatus, MessageStatus } from '../../generated/prisma/client.js';
import { AppConfig } from '../../config/app-config.service.js';
import { PrismaService } from '../../prisma/prisma.service.js';

const RANGES = { '7d': 7, '30d': 30, '90d': 90 } as const;
const rangeQuery = z.object({ range: z.enum(['7d', '30d', '90d']).default('30d') });
const CACHE_MS = 5 * 60_000;

/** docs/features/dashboard-analytics.md: database totals + Umami visitor stats. */
@Injectable()
export class DashboardService {
  private readonly logger = new Logger(DashboardService.name);
  private umamiCache = new Map<string, { at: number; value: unknown }>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: AppConfig,
  ) {}

  async get(range: keyof typeof RANGES) {
    const [published, drafts, unread, totalMessages, profile, latestMessages, recentProjects] = await Promise.all([
      this.prisma.project.count({ where: { status: ContentStatus.PUBLISHED, deletedAt: null } }),
      this.prisma.project.count({ where: { status: { not: ContentStatus.PUBLISHED }, deletedAt: null } }),
      this.prisma.contactMessage.count({ where: { status: MessageStatus.NEW } }),
      this.prisma.contactMessage.count({ where: { status: { not: MessageStatus.SPAM } } }),
      this.prisma.profile.findUnique({ where: { id: 1 }, select: { cvDownloadCount: true } }),
      this.prisma.contactMessage.findMany({
        where: { status: { not: MessageStatus.SPAM } },
        orderBy: { createdAt: 'desc' },
        take: 5,
        select: { id: true, name: true, subject: true, status: true, createdAt: true },
      }),
      this.prisma.project.findMany({
        where: { deletedAt: null },
        orderBy: { updatedAt: 'desc' },
        take: 5,
        select: { id: true, title: true, status: true, updatedAt: true },
      }),
    ]);
    return {
      totals: { projectsPublished: published, projectsDraft: drafts, unreadMessages: unread, totalMessages, cvDownloads: profile?.cvDownloadCount ?? 0 },
      latestMessages,
      recentProjects,
      visitors: await this.umami(range),
    };
  }

  /** Visitor stats from Umami; null when not configured or unreachable. */
  private async umami(range: keyof typeof RANGES) {
    const url = this.config.get('UMAMI_API_URL');
    const token = this.config.get('UMAMI_API_TOKEN');
    const site = this.config.get('UMAMI_WEBSITE_ID');
    if (!url || !token || !site) return null;
    const cached = this.umamiCache.get(range);
    if (cached && Date.now() - cached.at < CACHE_MS) return cached.value;
    const endAt = Date.now();
    const startAt = endAt - RANGES[range] * 24 * 3600_000;
    try {
      const res = await fetch(`${url}/websites/${site}/stats?startAt=${startAt}&endAt=${endAt}`, {
        headers: { authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(5000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const value = await res.json();
      this.umamiCache.set(range, { at: Date.now(), value });
      return value;
    } catch (error) {
      this.logger.warn(`Umami unavailable: ${String(error)}`);
      return null;
    }
  }
}

@Controller('admin/dashboard')
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get()
  get(@Query({ schema: rangeQuery }) query: z.infer<typeof rangeQuery>) {
    return this.dashboard.get(query.range);
  }
}

@Module({ controllers: [DashboardController], providers: [DashboardService] })
export class DashboardModule {}
