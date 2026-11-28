import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AuthenticationModule } from '@nestjs/authentication';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { CommonModule } from './common/common.module.js';
import { FeatureGuard } from './common/guards/feature.guard.js';
import { validateEnv } from './config/env.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { ContactModule } from './modules/contact/contact.module.js';
import { EducationsModule } from './modules/educations/educations.module.js';
import { PostsModule } from './modules/posts/posts.module.js';
import { ServicesModule } from './modules/services/services.module.js';
import { SettingsModule } from './modules/settings/settings.module.js';
import { TestimonialsModule } from './modules/testimonials/testimonials.module.js';
import { DashboardModule } from './modules/dashboard/dashboard.module.js';
import { ExperiencesModule } from './modules/experiences/experiences.module.js';
import { FeaturesModule } from './modules/features/features.module.js';
import { HealthModule } from './modules/health/health.module.js';
import { InternalModule } from './modules/internal/internal.module.js';
import { MailModule } from './modules/mail/mail.module.js';
import { MediaModule } from './modules/media/media.module.js';
import { PortalModule } from './modules/portal/portal.module.js';
import { ProfileModule } from './modules/profile/profile.module.js';
import { ProjectsModule } from './modules/projects/projects.module.js';
import { SkillsModule } from './modules/skills/skills.module.js';
import { StorageModule } from './modules/storage/storage.module.js';
import { PrismaModule } from './prisma/prisma.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    // Global guard: every route needs a valid access token unless marked @Public().
    AuthenticationModule.forRootAsync({
      useFactory: () => ({
        accessToken: { key: process.env.JWT_ACCESS_SECRET!, ttl: '15m' },
        refreshToken: false,
      }),
    }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 120 }]),
    PrismaModule,
    CommonModule,
    StorageModule,
    MailModule,
    MediaModule,
    AuthModule,
    ProfileModule,
    SkillsModule,
    ExperiencesModule,
    ProjectsModule,
    EducationsModule,
    ServicesModule,
    TestimonialsModule,
    PostsModule,
    SettingsModule,
    ContactModule,
    PortalModule,
    FeaturesModule,
    DashboardModule,
    HealthModule,
    InternalModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: FeatureGuard },
  ],
})
export class AppModule {}
