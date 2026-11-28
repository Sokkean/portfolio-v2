/** The signed-in admin as the app sees it (never contains secrets). */
export interface AuthUser {
  id: number;
  name: string;
  email: string;
  lastLoginAt: Date | null;
}

declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: AuthUser;
    /** Refresh tokens are ours (RefreshTokenService), so TokenService issues access tokens only. */
    refreshTokens: false;
  }
}

export interface RequestMeta {
  ip: string;
  userAgent: string;
}
