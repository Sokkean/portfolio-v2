import { Module } from '@nestjs/common';
import { ProfileAdminController } from './profile.admin.controller.js';
import { ProfilePublicController } from './profile.public.controller.js';
import { ProfileService, SocialLinksService } from './profile.service.js';

@Module({
  controllers: [ProfilePublicController, ProfileAdminController],
  providers: [ProfileService, SocialLinksService],
  exports: [ProfileService],
})
export class ProfileModule {}
