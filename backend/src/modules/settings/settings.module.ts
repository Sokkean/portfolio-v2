import { BadRequestException, Body, Controller, Get, Injectable, Module, Param, Put } from '@nestjs/common';
import { z } from 'zod';
import { Prisma } from '../../generated/prisma/client.js';
import { RevalidateService } from '../../common/services/revalidate.service.js';
import { optionalTranslatable } from '../../common/types/translatable.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { THEME_PRESETS } from './theme-presets.js';

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Use a hex color like #4f7cff');

export const HERO_BACKGROUNDS = ['particles', 'stars', 'aurora', 'grid', 'dots', 'gradient', 'none'] as const;
/** Where the background is shown: behind the hero only, or fixed behind every portal page. */
export const BACKGROUND_SCOPES = ['hero', 'page'] as const;
/** Portal page layouts (docs/features/portal/navigation-layout.md). */
export const PORTAL_LAYOUTS = ['classic', 'sidebar', 'dock', 'topbar', 'fullscreen'] as const;

/** Every settings key the admin can edit, with its shape (docs/features/settings.md, theme.md). */
const SCHEMAS = {
  general: z.object({ siteName: z.string().trim().min(1).max(60) }),
  seo: z.object({
    defaultTitle: optionalTranslatable(70),
    titleTemplate: z.string().trim().max(60).refine((v) => v.includes('%s'), 'Must contain %s'),
    defaultDescription: optionalTranslatable(160),
  }),
  theme: z.object({
    preset: z.enum(THEME_PRESETS.map((p) => p.key) as [string, ...string[]]),
    primaryColor: hex.nullable().default(null),
    defaultMode: z.enum(['dark', 'light']),
    allowToggle: z.boolean(),
    /** Hero / intro background style (docs/features/theme.md, Background styles). */
    background: z.enum(HERO_BACKGROUNDS).default('particles'),
    backgroundScope: z.enum(BACKGROUND_SCOPES).default('page'),
    layout: z.enum(PORTAL_LAYOUTS).default('classic'),
    particles: z.object({
      density: z.enum(['low', 'medium', 'high']),
      linkDistance: z.number().int().min(80).max(220),
      speed: z.number().min(0.05).max(1),
      interactive: z.boolean(),
      clickAddsDots: z.boolean(),
      depthLayers: z.boolean(),
    }),
  }),
  animations: z.object({
    enabled: z.boolean(),
    typingEffect: z.boolean(),
    scrollReveal: z.boolean(),
    clickEffect: z.object({ type: z.enum(['ripple', 'connect', 'none']) }),
  }),
  glass: z.object({ enabled: z.boolean() }),
} as const;
type SettingKey = keyof typeof SCHEMAS;
const keyParam = z.enum(Object.keys(SCHEMAS) as [SettingKey, ...SettingKey[]]);

@Injectable()
export class SettingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly revalidate: RevalidateService,
  ) {}

  async all() {
    const rows = await this.prisma.siteSetting.findMany();
    return Object.fromEntries(rows.map((r) => [r.key, r.value]));
  }

  async save(key: SettingKey, raw: unknown) {
    const parsed = SCHEMAS[key].safeParse(raw);
    if (!parsed.success) throw new BadRequestException(parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`));
    const value = parsed.data as Prisma.InputJsonValue;
    await this.prisma.siteSetting.upsert({ where: { key }, create: { key, value }, update: { value } });
    this.revalidate.all();
    return value;
  }
}

@Controller('admin')
export class SettingsAdminController {
  constructor(private readonly settings: SettingsService) {}

  @Get('settings')
  all() {
    return this.settings.all();
  }

  @Put('settings/:key')
  save(@Param('key', { schema: keyParam }) key: SettingKey, @Body() body: unknown) {
    return this.settings.save(key, body);
  }

  @Get('theme-presets')
  presets() {
    return THEME_PRESETS;
  }
}

@Module({ controllers: [SettingsAdminController], providers: [SettingsService] })
export class SettingsModule {}
