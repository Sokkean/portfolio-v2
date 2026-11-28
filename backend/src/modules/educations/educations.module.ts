import { Body, Controller, Delete, Get, HttpCode, Injectable, Module, Param, Patch, Post } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { z } from 'zod';
import { EducationType, type Education, type Media } from '../../generated/prisma/client.js';
import { ReqLocale } from '../../common/decorators/locale.decorator.js';
import { RequireFeature } from '../../common/guards/feature.guard.js';
import { SortableCrudService } from '../../common/services/sortable-crud.service.js';
import { RevalidateService } from '../../common/services/revalidate.service.js';
import { optionalTranslatable, translatable, type Locale } from '../../common/types/translatable.js';
import { idParam, optionalUrl, reorderSchema, type ReorderBody } from '../../common/utils/schemas.js';
import { localize } from '../../common/utils/translate.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { MediaService } from '../media/media.service.js';

const date = z.coerce.date().nullable().default(null);
const schema = z.object({
  type: z.enum(EducationType).default('DEGREE'),
  institution: z.string().trim().min(1).max(150),
  title: translatable(200),
  field: optionalTranslatable(150).nullable().default(null),
  startDate: date,
  endDate: date,
  issueDate: date,
  expiryDate: date,
  credentialUrl: optionalUrl,
  attachmentId: z.number().int().positive().nullable().default(null),
  description: optionalTranslatable(3000).nullable().default(null),
  isVisible: z.boolean().default(true),
});
type Body_ = z.infer<typeof schema>;
const updateSchema = schema.partial();
type Update = z.infer<typeof updateSchema>;

/** docs/features/education.md */
@Injectable()
export class EducationsService extends SortableCrudService<Education, Body_, Update> {
  constructor(
    prisma: PrismaService,
    revalidate: RevalidateService,
    private readonly media: MediaService,
  ) {
    super(prisma, revalidate, prisma.education);
  }

  async listWithFiles(publicOnly: boolean) {
    const rows = await this.prisma.education.findMany({
      where: publicOnly ? { isVisible: true } : {},
      include: { attachment: true },
      orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
    });
    return rows.map(({ attachment, ...e }) => ({ ...e, attachment: this.media.present(attachment as Media | null) }));
  }

  override async create(data: Body_) {
    await this.media.assertExists([data.attachmentId]);
    return super.create(data);
  }

  override async update(id: number, data: Update) {
    await this.media.assertExists([data.attachmentId]);
    return super.update(id, data);
  }
}

@Public()
@RequireFeature('education')
@Controller('public/educations')
export class EducationsPublicController {
  constructor(private readonly educations: EducationsService) {}

  @Get()
  async list(@ReqLocale() locale: Locale) {
    return localize(await this.educations.listWithFiles(true), locale);
  }
}

@Controller('admin/educations')
export class EducationsAdminController {
  constructor(private readonly educations: EducationsService) {}

  @Get()
  list() {
    return this.educations.listWithFiles(false);
  }

  @Post()
  create(@Body({ schema }) body: Body_) {
    return this.educations.create(body);
  }

  @Patch('reorder')
  @HttpCode(204)
  reorder(@Body({ schema: reorderSchema }) body: ReorderBody) {
    return this.educations.reorder(body.ids);
  }

  @Patch(':id')
  update(@Param('id', { schema: idParam }) id: number, @Body({ schema: updateSchema }) body: Update) {
    return this.educations.update(id, body);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', { schema: idParam }) id: number) {
    return this.educations.remove(id);
  }
}


@Module({ controllers: [EducationsPublicController, EducationsAdminController], providers: [EducationsService] })
export class EducationsModule {}
