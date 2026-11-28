import { Controller, Get, Module, Param } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { z } from 'zod';
import { ReqLocale } from '../../common/decorators/locale.decorator.js';
import type { Locale } from '../../common/types/translatable.js';
import { FeaturesService } from '../features/features.service.js';
import { ProfileModule } from '../profile/profile.module.js';
import { PortalAdminController, PortalAdminService } from './portal-admin.js';
import { PortalService } from './portal.service.js';

const pageKey = z.string().regex(/^[a-z0-9-]{1,40}$/);

@Public()
@Controller('public')
export class PortalPublicController {
  constructor(
    private readonly portal: PortalService,
    private readonly features: FeaturesService,
  ) {}

  @Get('portal')
  get(@ReqLocale() locale: Locale) {
    return this.portal.get(locale);
  }

  @Get('settings')
  settings() {
    return this.portal.settings();
  }

  @Get('features')
  async activeFeatures() {
    return [...(await this.features.activeKeys())];
  }

  @Get('seo/:pageKey')
  seo(@Param('pageKey', { schema: pageKey }) key: string, @ReqLocale() locale: Locale) {
    return this.portal.seo(key, locale);
  }
}

@Module({
  imports: [ProfileModule],
  controllers: [PortalPublicController, PortalAdminController],
  providers: [PortalService, PortalAdminService],
})
export class PortalModule {}
