import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { AppConfig } from '../../config/app-config.service.js';
import { randomToken, sha256 } from '../../common/utils/crypto.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { RequestMeta } from './auth.types.js';

/**
 * Rotating refresh tokens stored hashed (docs/features/auth.md):
 * each token works once; reusing a spent token revokes its whole family.
 */
@Injectable()
export class RefreshTokenService {
  private readonly logger = new Logger(RefreshTokenService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: AppConfig,
  ) {}

  get maxAgeMs(): number {
    return this.config.get('REFRESH_TOKEN_DAYS') * 24 * 60 * 60 * 1000;
  }

  /** Starts a new family (a new sign-in). */
  create(userId: number, meta: RequestMeta, familyId = randomToken(16)): Promise<string> {
    return this.store(userId, familyId, meta);
  }

  /** Spends `token` and returns a new one in the same family. */
  async rotate(token: string, meta: RequestMeta): Promise<{ userId: number; token: string }> {
    const row = await this.prisma.refreshToken.findUnique({ where: { tokenHash: sha256(token) } });
    if (!row) throw new UnauthorizedException('Session expired');
    if (row.usedAt || row.revokedAt) {
      this.logger.warn(`Refresh token reused for user ${row.userId}: revoking family`);
      await this.revokeFamily(row.familyId);
      throw new UnauthorizedException('Session expired');
    }
    if (row.expiresAt < new Date()) throw new UnauthorizedException('Session expired');

    // Mark as used only if nobody else did it first (two tabs refreshing at once).
    const spent = await this.prisma.refreshToken.updateMany({
      where: { id: row.id, usedAt: null, revokedAt: null },
      data: { usedAt: new Date() },
    });
    if (spent.count !== 1) {
      await this.revokeFamily(row.familyId);
      throw new UnauthorizedException('Session expired');
    }
    return { userId: row.userId, token: await this.store(row.userId, row.familyId, meta) };
  }

  async familyOf(token: string | undefined): Promise<string | null> {
    if (!token) return null;
    const row = await this.prisma.refreshToken.findUnique({ where: { tokenHash: sha256(token) }, select: { familyId: true } });
    return row?.familyId ?? null;
  }

  async revoke(token: string | undefined): Promise<void> {
    const family = await this.familyOf(token);
    if (family) await this.revokeFamily(family);
  }

  async revokeFamily(familyId: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({ where: { familyId, revokedAt: null }, data: { revokedAt: new Date() } });
  }

  /** Every session of the user, except `keepFamilyId` (the current one) when given. */
  async revokeAll(userId: number, keepFamilyId?: string | null): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null, ...(keepFamilyId && { familyId: { not: keepFamilyId } }) },
      data: { revokedAt: new Date() },
    });
  }

  private async store(userId: number, familyId: string, meta: RequestMeta): Promise<string> {
    const token = randomToken(32);
    await this.prisma.refreshToken.create({
      data: {
        userId,
        familyId,
        tokenHash: sha256(token),
        expiresAt: new Date(Date.now() + this.maxAgeMs),
        ip: meta.ip,
        userAgent: meta.userAgent.slice(0, 300),
      },
    });
    return token;
  }
}
