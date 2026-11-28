import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { AuthUser } from './auth.types.js';

const publicFields = { id: true, name: true, email: true, lastLoginAt: true } as const;

/** Keeps the password hash inside this file: everything else gets `AuthUser`. */
@Injectable()
export class UsersRepository {
  constructor(private readonly prisma: PrismaService) {}

  findById(id: number): Promise<AuthUser | null> {
    return this.prisma.user.findUnique({ where: { id }, select: publicFields });
  }

  async findCredentials(email: string) {
    const row = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      select: { ...publicFields, passwordHash: true, failedAttempts: true, lockedUntil: true, lastLoginIp: true },
    });
    if (!row) return null;
    const { passwordHash, failedAttempts, lockedUntil, lastLoginIp, ...user } = row;
    return { user, passwordHash, failedAttempts, lockedUntil, lastLoginIp };
  }

  async passwordHash(id: number): Promise<string | null> {
    const row = await this.prisma.user.findUnique({ where: { id }, select: { passwordHash: true } });
    return row?.passwordHash ?? null;
  }
}
