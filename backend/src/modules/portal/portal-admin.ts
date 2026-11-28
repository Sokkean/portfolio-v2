import { BadRequestException, Body, Controller, Get, HttpCode, Injectable, Param, Patch, Put } from '@nestjs/common';
import { z } from 'zod';
import { Prisma } from '../../generated/prisma/client.js';
import { RevalidateService } from '../../common/services/revalidate.service.js';
import { optionalTranslatable, translatable } from '../../common/types/translatable.js';
import { PrismaService } from '../../prisma/prisma.service.js';

const sectionSchema = z.object({
  heading: optionalTranslatable(150).nullable(),
  subheading: optionalTranslatable(300).nullable(),
  // Texts inside content are { en, km } objects rendered as plain text by the portal.
  content: z.record(z.string(), z.unknown()),
  isVisible: z.boolean(),
});
const orderSchema = z.object({ keys: z.array(z.string().max(40)).min(1).max(50) });
const navSchema = z.object({
  items: z
    .array(
      z.object({
        label: translatable(40),
        href: z.string().trim().min(1).max(300),
        icon: z.string().max(100).nullable().default(null),
        feature: z.string().max(40).nullable().default(null),
        targetBlank: z.boolean().default(false),
        isVisible: z.boolean().default(true),
      }),
    )
    .max(12),
});
const seoSchema = z.object({
  metaTitle: optionalTranslatable(70).nullable(),
  metaDescription: optionalTranslatable(160).nullable(),
  ogImageId: z.number().int().positive().nullable(),
});
const pageKey = z.string().regex(/^[a-z0-9-]{1,40}$/);
const sectionKey = z.string().regex(/^[a-z0-9-]{1,40}$/);

const jsonOrNull = (v: unknown) => (v === null ? Prisma.DbNull : (v as Prisma.InputJsonValue));

/** Admin editing of the portal page around the content (docs/features/portal-content.md). */
@Injectable()
export class PortalAdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly revalidate: RevalidateService,
  ) {}

  sections() {
    return this.prisma.portalSection.findMany({ orderBy: { sortOrder: 'asc' } });
  }

  async saveSection(key: string, body: z.infer<typeof sectionSchema>) {
    if (!body.isVisible && (await this.prisma.portalSection.count({ where: { isVisible: true, key: { not: key } } })) === 0) {
      throw new BadRequestException('At least one section must stay visible');
    }
    const row = await this.prisma.portalSection.update({
      where: { key },
      data: {
        heading: jsonOrNull(body.heading),
        subheading: jsonOrNull(body.subheading),
        content: body.content as Prisma.InputJsonValue,
        isVisible: body.isVisible,
      },
    });
    this.revalidate.all();
    return row;
  }

  async reorder(keys: string[]) {
    await this.prisma.$transaction(keys.map((key, i) => this.prisma.portalSection.update({ where: { key }, data: { sortOrder: i } })));
    this.revalidate.all();
  }

  navigation() {
    return this.prisma.navItem.findMany({ orderBy: { sortOrder: 'asc' } });
  }

  async saveNavigation({ items }: z.infer<typeof navSchema>) {
    await this.prisma.$transaction([
      this.prisma.navItem.deleteMany(),
      this.prisma.navItem.createMany({ data: items.map((item, sortOrder) => ({ ...item, sortOrder })) }),
    ]);
    this.revalidate.all();
    return this.navigation();
  }

  seo() {
    return this.prisma.pageSeo.findMany({ orderBy: { pageKey: 'asc' } });
  }

  async saveSeo(key: string, body: z.infer<typeof seoSchema>) {
    const data = { metaTitle: jsonOrNull(body.metaTitle), metaDescription: jsonOrNull(body.metaDescription), ogImageId: body.ogImageId };
    const row = await this.prisma.pageSeo.upsert({ where: { pageKey: key }, create: { pageKey: key, ...data }, update: data });
    this.revalidate.all();
    return row;
  }
}

@Controller('admin/portal')
export class PortalAdminController {
  constructor(private readonly portal: PortalAdminService) {}

  @Get('sections')
  sections() {
    return this.portal.sections();
  }

  @Patch('sections/reorder')
  @HttpCode(204)
  reorder(@Body({ schema: orderSchema }) body: z.infer<typeof orderSchema>) {
    return this.portal.reorder(body.keys);
  }

  @Put('sections/:key')
  saveSection(@Param('key', { schema: sectionKey }) key: string, @Body({ schema: sectionSchema }) body: z.infer<typeof sectionSchema>) {
    return this.portal.saveSection(key, body);
  }

  @Get('navigation')
  navigation() {
    return this.portal.navigation();
  }

  @Put('navigation')
  saveNavigation(@Body({ schema: navSchema }) body: z.infer<typeof navSchema>) {
    return this.portal.saveNavigation(body);
  }

  @Get('seo')
  seo() {
    return this.portal.seo();
  }

  @Put('seo/:pageKey')
  saveSeo(@Param('pageKey', { schema: pageKey }) key: string, @Body({ schema: seoSchema }) body: z.infer<typeof seoSchema>) {
    return this.portal.saveSeo(key, body);
  }
}
