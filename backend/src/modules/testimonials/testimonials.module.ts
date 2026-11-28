import { Body, Controller, Delete, Get, HttpCode, Injectable, Module, Param, Patch, Post } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { z } from 'zod';
import type { Testimonial } from '../../generated/prisma/client.js';
import { ReqLocale } from '../../common/decorators/locale.decorator.js';
import { RequireFeature } from '../../common/guards/feature.guard.js';
import { SortableCrudService } from '../../common/services/sortable-crud.service.js';
import { RevalidateService } from '../../common/services/revalidate.service.js';
import { translatable, type Locale } from '../../common/types/translatable.js';
import { idParam, optionalText, reorderSchema, type ReorderBody } from '../../common/utils/schemas.js';
import { localize } from '../../common/utils/translate.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { MediaService } from '../media/media.service.js';

const schema = z.object({
  name: z.string().trim().min(1).max(100),
  position: optionalText(100),
  company: optionalText(100),
  avatarId: z.number().int().positive().nullable().default(null),
  content: translatable(500),
  rating: z.number().int().min(1).max(5).default(5),
  isVisible: z.boolean().default(true),
});
type TestimonialBody = z.infer<typeof schema>;
const updateSchema = schema.partial();
type TestimonialUpdate = z.infer<typeof updateSchema>;

/** docs/features/testimonials.md */
@Injectable()
export class TestimonialsService extends SortableCrudService<Testimonial, TestimonialBody, TestimonialUpdate> {
  constructor(
    prisma: PrismaService,
    revalidate: RevalidateService,
    private readonly media: MediaService,
  ) {
    super(prisma, revalidate, prisma.testimonial);
  }

  async listWithAvatars(publicOnly: boolean) {
    const rows = await this.prisma.testimonial.findMany({
      where: publicOnly ? { isVisible: true } : {},
      include: { avatar: true },
      orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
    });
    return rows.map(({ avatar, ...t }) => ({ ...t, avatar: this.media.present(avatar) }));
  }

  override async create(data: TestimonialBody) {
    await this.media.assertExists([data.avatarId]);
    return super.create(data);
  }

  override async update(id: number, data: TestimonialUpdate) {
    await this.media.assertExists([data.avatarId]);
    return super.update(id, data);
  }
}

@Public()
@RequireFeature('testimonials')
@Controller('public/testimonials')
export class TestimonialsPublicController {
  constructor(private readonly testimonials: TestimonialsService) {}

  @Get()
  async list(@ReqLocale() locale: Locale) {
    return localize(await this.testimonials.listWithAvatars(true), locale);
  }
}

@Controller('admin/testimonials')
export class TestimonialsAdminController {
  constructor(private readonly testimonials: TestimonialsService) {}

  @Get()
  list() {
    return this.testimonials.listWithAvatars(false);
  }

  @Post()
  create(@Body({ schema }) body: TestimonialBody) {
    return this.testimonials.create(body);
  }

  @Patch('reorder')
  @HttpCode(204)
  reorder(@Body({ schema: reorderSchema }) body: ReorderBody) {
    return this.testimonials.reorder(body.ids);
  }

  @Patch(':id')
  update(@Param('id', { schema: idParam }) id: number, @Body({ schema: updateSchema }) body: TestimonialUpdate) {
    return this.testimonials.update(id, body);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', { schema: idParam }) id: number) {
    return this.testimonials.remove(id);
  }
}

@Module({ controllers: [TestimonialsPublicController, TestimonialsAdminController], providers: [TestimonialsService] })
export class TestimonialsModule {}
