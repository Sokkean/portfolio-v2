import 'dotenv/config';
import { StandardSchemaValidationPipe } from '@nestjs/common';
import { HttpAdapterHost, NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module.js';
import { PrismaExceptionFilter } from './common/filters/prisma-exception.filter.js';
import { TransformInterceptor } from './common/interceptors/transform.interceptor.js';
import { LOCAL_UPLOAD_DIR } from './modules/storage/storage.service.js';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  app.set('trust proxy', 1); // real client IP behind the Render / Nuxt proxy
  app.setGlobalPrefix('api');
  app.use(cookieParser());
  app.useGlobalPipes(new StandardSchemaValidationPipe());
  app.useGlobalInterceptors(new TransformInterceptor());
  app.useGlobalFilters(new PrismaExceptionFilter(app.get(HttpAdapterHost).httpAdapter));
  app.enableShutdownHooks();

  if ((process.env.STORAGE_DRIVER ?? 'local') === 'local') {
    // Dev only: serve uploaded files (production serves them from the GitHub media repo via jsDelivr).
    app.useStaticAssets(LOCAL_UPLOAD_DIR, {
      prefix: '/api/uploads',
      maxAge: '7d',
      setHeaders: (res) => res.setHeader('X-Content-Type-Options', 'nosniff'),
    });
  }

  await listenWithRetry(app, Number(process.env.PORT ?? 3001));
}

/**
 * In watch mode on Windows the new process can start before the old one has released
 * the port; wait for it instead of crashing (production listens once).
 */
async function listenWithRetry(app: NestExpressApplication, port: number) {
  const attempts = process.env.NODE_ENV === 'production' ? 1 : 20;
  for (let i = 1; ; i++) {
    try {
      return await app.listen(port);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EADDRINUSE' || i >= attempts) throw error;
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  }
}
await bootstrap();
