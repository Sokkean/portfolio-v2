import { BadRequestException, HttpException, HttpStatus, Injectable, UnauthorizedException } from '@nestjs/common';
import { PasswordHasher, TokenService } from '@nestjs/authentication';
import { AppConfig } from '../../config/app-config.service.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { MailService } from '../mail/mail.service.js';
import { newLoginMail } from '../mail/mail.templates.js';
import type { AuthUser, RequestMeta } from './auth.types.js';
import { RefreshTokenService } from './refresh-token.service.js';
import { UsersRepository } from './users.repository.js';

const MAX_FAILED_LOGINS = 5;
const LOCK_MINUTES = 15;
const INVALID = 'Invalid email or password';

export interface SignedIn {
  accessToken: string;
  expiresIn: number;
  refreshToken: string;
  user: AuthUser;
}

/** docs/features/auth.md: single admin, email + password. */
@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly users: UsersRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokens: TokenService,
    private readonly refreshTokens: RefreshTokenService,
    private readonly mail: MailService,
    private readonly config: AppConfig,
  ) {}

  async login(email: string, password: string, meta: RequestMeta): Promise<SignedIn> {
    const found = await this.users.findCredentials(email);
    // Always check a hash (a dummy one for unknown emails): timing must not reveal accounts.
    const valid = await this.passwordHasher.verify(password, found?.passwordHash);
    if (!found) throw new UnauthorizedException(INVALID);

    if (found.lockedUntil && found.lockedUntil > new Date()) {
      throw new HttpException('Too many failed attempts. Try again in 15 minutes.', HttpStatus.TOO_MANY_REQUESTS);
    }
    if (!valid) {
      await this.recordFailure(found.user.id, found.failedAttempts);
      throw new UnauthorizedException(INVALID);
    }
    if (this.passwordHasher.needsRehash(found.passwordHash)) {
      await this.prisma.user.update({ where: { id: found.user.id }, data: { passwordHash: await this.passwordHasher.hash(password) } });
    }

    await this.prisma.user.update({
      where: { id: found.user.id },
      data: { failedAttempts: 0, lockedUntil: null, lastLoginAt: new Date(), lastLoginIp: meta.ip },
    });
    if (found.lastLoginIp && found.lastLoginIp !== meta.ip) {
      void this.mail.trySend(newLoginMail(this.notifyAddress(found.user), meta.ip, meta.userAgent, new Date()));
    }
    return this.issue(found.user.id, meta);
  }

  async refresh(refreshToken: string | undefined, meta: RequestMeta): Promise<SignedIn> {
    if (!refreshToken) throw new UnauthorizedException('Session expired');
    const { userId, token } = await this.refreshTokens.rotate(refreshToken, meta);
    const user = await this.users.findById(userId);
    if (!user) throw new UnauthorizedException('Session expired');
    const { accessToken, expiresIn } = await this.tokens.issue(String(userId), { method: 'refresh' });
    return { accessToken, expiresIn, refreshToken: token, user };
  }

  logout(refreshToken: string | undefined) {
    return this.refreshTokens.revoke(refreshToken);
  }

  logoutAll(userId: number) {
    return this.refreshTokens.revokeAll(userId);
  }

  async updateAccount(userId: number, data: { name: string; email: string }) {
    await this.prisma.user.update({ where: { id: userId }, data: { name: data.name, email: data.email.toLowerCase() } });
    return this.users.findById(userId);
  }

  async changePassword(userId: number, currentPassword: string, newPassword: string, currentRefreshToken?: string) {
    const valid = await this.passwordHasher.verify(currentPassword, await this.users.passwordHash(userId));
    if (!valid) throw new BadRequestException('Current password is incorrect');
    await this.prisma.user.update({ where: { id: userId }, data: { passwordHash: await this.passwordHasher.hash(newPassword) } });
    await this.refreshTokens.revokeAll(userId, await this.refreshTokens.familyOf(currentRefreshToken));
  }

  private async issue(userId: number, meta: RequestMeta): Promise<SignedIn> {
    const { accessToken, expiresIn } = await this.tokens.issue(String(userId), { method: 'password' });
    const refreshToken = await this.refreshTokens.create(userId, meta);
    return { accessToken, expiresIn, refreshToken, user: (await this.users.findById(userId))! };
  }

  private async recordFailure(userId: number, failedAttempts: number) {
    const attempts = failedAttempts + 1;
    await this.prisma.user.update({
      where: { id: userId },
      data:
        attempts >= MAX_FAILED_LOGINS
          ? { failedAttempts: 0, lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60_000) }
          : { failedAttempts: attempts },
    });
  }

  private notifyAddress(user: AuthUser): string {
    return this.config.get('ADMIN_NOTIFY_EMAIL') ?? user.email;
  }
}
