import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';

const CACHE_MS = 30_000;

/** Feature toggles (docs/features/feature-toggles.md). Status is cached briefly. */
@Injectable()
export class FeaturesService {
  private cache: { at: number; active: Set<string> } | null = null;

  constructor(private readonly prisma: PrismaService) {}

  async activeKeys(): Promise<Set<string>> {
    if (this.cache && Date.now() - this.cache.at < CACHE_MS) return this.cache.active;
    const rows = await this.prisma.feature.findMany({ where: { isActive: true }, select: { key: true } });
    this.cache = { at: Date.now(), active: new Set(rows.map((r) => r.key)) };
    return this.cache.active;
  }

  async isActive(key: string): Promise<boolean> {
    return (await this.activeKeys()).has(key);
  }

  invalidate() {
    this.cache = null;
  }
}
