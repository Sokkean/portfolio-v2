import { BadRequestException, Body, Controller, Get, Global, Injectable, Module, Param, Patch } from '@nestjs/common';
import { z } from 'zod';
import { RevalidateService } from '../../common/services/revalidate.service.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { FeaturesService } from './features.service.js';

const keyParam = z.string().regex(/^[a-z_]{2,40}$/);
const toggleSchema = z.object({ isActive: z.boolean() });

/** What visitors lose when a feature is switched off (shown in the admin confirm dialog). */
const HIDES: Record<string, string> = {
  skills: 'Skills section',
  experience: 'Experience section',
  education: 'Education section',
  projects: 'Featured Projects section, /projects pages, Projects menu link',
  services: 'Services section',
  testimonials: 'Testimonials section',
  blog: 'Blog section, /blog pages',
  contact_form: 'Contact form (email and phone still shown)',
  cv_download: 'Download CV button',
  portal_intro: 'Intro screen with only your name (click to enter)',
  portal_animations: 'All animations (the site becomes static)',
  portal_click_effect: 'Ripple at the click point',
  portal_glass: 'Frosted glass panels (solid panels instead)',
  portal_back_to_top: 'Back-to-top button',
  portal_share_buttons: 'Share buttons on project pages',
  portal_language_switch: 'EN / KH language switch',
};

/** Not built yet: listed so the admin sees what is coming, but cannot be switched on. */
const COMING_SOON = new Set(['portal_language_switch']);

/** docs/features/feature-toggles.md */
@Injectable()
export class FeatureAdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly features: FeaturesService,
    private readonly revalidate: RevalidateService,
  ) {}

  async list() {
    const rows = await this.prisma.feature.findMany({ orderBy: [{ group: 'asc' }, { name: 'asc' }] });
    return rows.map((f) => ({ ...f, hides: HIDES[f.key] ?? '', comingSoon: COMING_SOON.has(f.key) }));
  }

  async toggle(key: string, isActive: boolean) {
    const feature = await this.prisma.feature.findUniqueOrThrow({ where: { key } });
    if (feature.isCore) throw new BadRequestException('Core features cannot be switched off');
    if (isActive && COMING_SOON.has(key)) throw new BadRequestException(`${feature.name} is not built yet`);
    const row = await this.prisma.feature.update({ where: { key }, data: { isActive } });
    this.features.invalidate();
    this.revalidate.all();
    return { ...row, hides: HIDES[key] ?? '', comingSoon: COMING_SOON.has(key) };
  }
}

@Controller('admin/features')
export class FeaturesAdminController {
  constructor(private readonly admin: FeatureAdminService) {}

  @Get()
  list() {
    return this.admin.list();
  }

  @Patch(':key')
  toggle(@Param('key', { schema: keyParam }) key: string, @Body({ schema: toggleSchema }) body: z.infer<typeof toggleSchema>) {
    return this.admin.toggle(key, body.isActive);
  }
}

@Global()
@Module({ controllers: [FeaturesAdminController], providers: [FeatureAdminService] })
export class FeaturesModule {}
