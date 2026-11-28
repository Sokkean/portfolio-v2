import { Global, Module } from '@nestjs/common';
import { AppConfig } from '../config/app-config.service.js';
import { FeaturesService } from '../modules/features/features.service.js';
import { RevalidateService } from './services/revalidate.service.js';

/** Providers every feature module uses. */
@Global()
@Module({
  providers: [AppConfig, RevalidateService, FeaturesService],
  exports: [AppConfig, RevalidateService, FeaturesService],
})
export class CommonModule {}
