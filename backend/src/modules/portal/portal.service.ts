import { Injectable } from '@nestjs/common';
import type { Locale } from '../../common/types/translatable.js';
import { localize } from '../../common/utils/translate.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { FeaturesService } from '../features/features.service.js';
import { MediaService } from '../media/media.service.js';
import { ProfileService } from '../profile/profile.service.js';
import { resolveTheme } from '../settings/theme-presets.js';

/** Which feature a home-page section belongs to (sections not listed are core). */
const SECTION_FEATURE: Record<string, string> = {
  skills: 'skills',
  experience: 'experience',
  education: 'education',
  projects: 'projects',
  services: 'services',
  testimonials: 'testimonials',
  blog: 'blog',
};

/** Settings keys visitors may read. */
const PUBLIC_SETTINGS = ['general', 'seo', 'theme', 'animations', 'glass'];

/**
 * Everything the portal layout needs in one request (docs/features/portal-content.md):
 * navbar, footer, profile, visible sections of active features, settings.
 */
@Injectable()
export class PortalService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly features: FeaturesService,
    private readonly profile: ProfileService,
    private readonly media: MediaService,
  ) {}

  async get(locale: Locale) {
    const [active, sections, navItems, profile, settings] = await Promise.all([
      this.features.activeKeys(),
      this.prisma.portalSection.findMany({ where: { isVisible: true }, orderBy: { sortOrder: 'asc' } }),
      this.prisma.navItem.findMany({ where: { isVisible: true }, orderBy: { sortOrder: 'asc' } }),
      this.profile.get({ visibleLinksOnly: true }),
      this.settings(),
    ]);
    const isOn = (feature: string | null | undefined) => !feature || active.has(feature);
    const footer = sections.find((s) => s.key === 'footer');
    const { cvDownloadCount: _count, ...publicProfile } = profile;

    return localize(
      {
        activeFeatures: [...active],
        settings,
        profile: publicProfile,
        navbar: navItems
          .filter((n) => isOn(n.feature))
          .map(({ id, label, href, icon, targetBlank }) => ({ id, label, href, icon, targetBlank })),
        footer: footer?.content ?? {},
        sections: sections
          .filter((s) => s.key !== 'footer' && isOn(SECTION_FEATURE[s.key]))
          .map(({ key, type, heading, subheading, content }) => ({ key, type, heading, subheading, content })),
      },
      locale,
    );
  }

  /** Public settings; the theme also carries its resolved color tokens for Dark and Light. */
  async settings(): Promise<Record<string, unknown>> {
    const rows = await this.prisma.siteSetting.findMany({ where: { key: { in: PUBLIC_SETTINGS } } });
    const settings: Record<string, unknown> = Object.fromEntries(rows.map((r) => [r.key, r.value]));
    const theme = (settings.theme ?? {}) as { preset?: string; primaryColor?: string | null };
    settings.theme = { ...theme, tokens: resolveTheme(theme.preset, theme.primaryColor) };
    return settings;
  }

  async seo(pageKey: string, locale: Locale) {
    const [page, settings] = await Promise.all([
      this.prisma.pageSeo.findUnique({ where: { pageKey }, include: { ogImage: true } }),
      this.prisma.siteSetting.findUnique({ where: { key: 'seo' } }),
    ]);
    const defaults = (settings?.value ?? {}) as Record<string, unknown>;
    return localize(
      {
        title: page?.metaTitle ?? defaults.defaultTitle ?? null,
        description: page?.metaDescription ?? defaults.defaultDescription ?? null,
        titleTemplate: defaults.titleTemplate ?? '%s',
        ogImage: this.media.present(page?.ogImage)?.url ?? null,
      },
      locale,
    );
  }
}
