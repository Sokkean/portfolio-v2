import { Global, Module } from '@nestjs/common';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { JwtAuth } from './jwt.auth.js';
import { RefreshTokenService } from './refresh-token.service.js';
import { TurnstileService } from './turnstile.service.js';
import { UsersRepository } from './users.repository.js';

@Global()
@Module({
  controllers: [AuthController],
  providers: [AuthService, JwtAuth, RefreshTokenService, TurnstileService, UsersRepository],
  exports: [TurnstileService],
})
export class AuthModule {}
