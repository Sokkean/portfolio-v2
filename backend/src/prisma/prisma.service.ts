import { Injectable, type OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '../generated/prisma/client.js';
import { AppConfig } from '../config/app-config.service.js';
import { createPgAdapter } from './pg-adapter.js';

/** The one Prisma client of the app (one connection pool). */
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  constructor(config: AppConfig) {
    super({ adapter: createPgAdapter(config.get('DATABASE_URL')) });
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
