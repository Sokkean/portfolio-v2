import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Put } from '@nestjs/common';
import { idParam, reorderSchema, type ReorderBody } from '../../common/utils/schemas.js';
import {
  profileSchema,
  type ProfileBody,
  socialLinkSchema,
  type SocialLinkBody,
  socialLinkUpdateSchema,
  type SocialLinkUpdate,
} from './profile.schemas.js';
import { ProfileService, SocialLinksService } from './profile.service.js';

@Controller('admin')
export class ProfileAdminController {
  constructor(
    private readonly profile: ProfileService,
    private readonly socialLinks: SocialLinksService,
  ) {}

  @Get('profile')
  get() {
    return this.profile.get({ visibleLinksOnly: false });
  }

  @Put('profile')
  update(@Body({ schema: profileSchema }) body: ProfileBody) {
    return this.profile.update(body);
  }

  @Get('social-links')
  listLinks() {
    return this.socialLinks.list();
  }

  @Post('social-links')
  createLink(@Body({ schema: socialLinkSchema }) body: SocialLinkBody) {
    return this.socialLinks.create(body);
  }

  @Patch('social-links/reorder')
  @HttpCode(204)
  reorderLinks(@Body({ schema: reorderSchema }) body: ReorderBody) {
    return this.socialLinks.reorder(body.ids);
  }

  @Patch('social-links/:id')
  updateLink(@Param('id', { schema: idParam }) id: number, @Body({ schema: socialLinkUpdateSchema }) body: SocialLinkUpdate) {
    return this.socialLinks.update(id, body);
  }

  @Delete('social-links/:id')
  @HttpCode(204)
  removeLink(@Param('id', { schema: idParam }) id: number) {
    return this.socialLinks.remove(id);
  }
}
