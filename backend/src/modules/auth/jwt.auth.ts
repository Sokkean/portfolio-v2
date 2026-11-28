import { Injectable } from '@nestjs/common';
import { AuthenticationRegistry, type JwtClaims, JwtBearerProvider } from '@nestjs/authentication';
import type { AuthUser } from './auth.types.js';
import { UsersRepository } from './users.repository.js';

/**
 * Verifies `Authorization: Bearer <access token>` and loads the admin on every request.
 */
@Injectable()
export class JwtAuth extends JwtBearerProvider<AuthUser> {
  constructor(
    private readonly users: UsersRepository,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerProvider(this);
  }

  async validate({ sub }: JwtClaims) {
    return sub ? this.users.findById(Number(sub)) : null;
  }
}
