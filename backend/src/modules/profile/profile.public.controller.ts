import { Controller, Get, StreamableFile } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { ReqLocale } from '../../common/decorators/locale.decorator.js';
import { RequireFeature } from '../../common/guards/feature.guard.js';
import type { Locale } from '../../common/types/translatable.js';
import { localize } from '../../common/utils/translate.js';
import { ProfileService } from './profile.service.js';

@Public()
@Controller('public/profile')
export class ProfilePublicController {
  constructor(private readonly profile: ProfileService) {}

  @Get()
  async get(@ReqLocale() locale: Locale) {
    const { cvDownloadCount: _count, ...profile } = await this.profile.get({ visibleLinksOnly: true });
    return localize(profile, locale);
  }

  /** Sends the CV as a download with its original file name (works for local disk and GitHub storage). */
  @Get('cv')
  @RequireFeature('cv_download')
  async cv() {
    const { data, mimeType, fileName } = await this.profile.cvFile();
    const ascii = fileName.replace(/[^\x20-\x7e]/g, '_').replace(/"/g, '');
    return new StreamableFile(data, {
      type: mimeType,
      length: data.length,
      disposition: `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(fileName)}`,
    });
  }
}
