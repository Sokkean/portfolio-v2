import { Body, Controller, Get, HttpCode, Patch, Post, Req, Res } from '@nestjs/common';
import { CurrentUser, Public } from '@nestjs/authentication';
import { Throttle } from '@nestjs/throttler';
import type { CookieOptions, Request, Response } from 'express';
import { z } from 'zod';
import { AppConfig } from '../../config/app-config.service.js';
import { AuthService, type SignedIn } from './auth.service.js';
import type { AuthUser, RequestMeta } from './auth.types.js';
import { RefreshTokenService } from './refresh-token.service.js';
import { TurnstileService } from './turnstile.service.js';

const REFRESH_COOKIE = 'rt';

const loginSchema = z.object({
  email: z.email().max(200),
  password: z.string().min(1).max(500),
  turnstileToken: z.string().max(4096).optional(),
});
const accountSchema = z.object({ name: z.string().trim().min(1).max(100), email: z.email().max(200) });
const passwordSchema = z.object({
  currentPassword: z.string().min(1).max(500),
  newPassword: z.string().min(8, 'At least 8 characters').max(500),
});

/** docs/features/auth.md */
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly refreshTokens: RefreshTokenService,
    private readonly turnstile: TurnstileService,
    private readonly config: AppConfig,
  ) {}

  @Public()
  @Post('login')
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async login(
    @Body({ schema: loginSchema }) body: z.infer<typeof loginSchema>,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.turnstile.assertHuman(body.turnstileToken, meta(req).ip);
    return this.respond(await this.auth.login(body.email, body.password, meta(req)), res);
  }

  @Public()
  @Post('refresh')
  @HttpCode(200)
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    try {
      return this.respond(await this.auth.refresh(refreshCookie(req), meta(req)), res);
    } catch (error) {
      res.clearCookie(REFRESH_COOKIE, this.cookieOptions());
      throw error;
    }
  }

  @Public()
  @Post('logout')
  @HttpCode(204)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    await this.auth.logout(refreshCookie(req));
    res.clearCookie(REFRESH_COOKIE, this.cookieOptions());
  }

  @Post('logout-all')
  @HttpCode(204)
  async logoutAll(@CurrentUser('id') userId: number, @Res({ passthrough: true }) res: Response) {
    await this.auth.logoutAll(userId);
    res.clearCookie(REFRESH_COOKIE, this.cookieOptions());
  }

  @Get('me')
  me(@CurrentUser() user: AuthUser) {
    return user;
  }

  @Patch('account')
  updateAccount(@CurrentUser('id') userId: number, @Body({ schema: accountSchema }) body: z.infer<typeof accountSchema>) {
    return this.auth.updateAccount(userId, body);
  }

  @Patch('change-password')
  @HttpCode(204)
  async changePassword(
    @CurrentUser('id') userId: number,
    @Body({ schema: passwordSchema }) body: z.infer<typeof passwordSchema>,
    @Req() req: Request,
  ) {
    await this.auth.changePassword(userId, body.currentPassword, body.newPassword, refreshCookie(req));
  }

  /** Sets the refresh cookie; the body never contains the refresh token. */
  private respond({ refreshToken, ...rest }: SignedIn, res: Response) {
    res.cookie(REFRESH_COOKIE, refreshToken, { ...this.cookieOptions(), maxAge: this.refreshTokens.maxAgeMs });
    return rest;
  }

  private cookieOptions(): CookieOptions {
    return { httpOnly: true, secure: this.config.isProduction, sameSite: 'strict', path: '/api/auth' };
  }
}

function refreshCookie(req: Request): string | undefined {
  return (req.cookies as Record<string, string | undefined> | undefined)?.[REFRESH_COOKIE];
}

function meta(req: Request): RequestMeta {
  return { ip: req.ip ?? 'unknown', userAgent: req.get('user-agent') ?? 'unknown' };
}
