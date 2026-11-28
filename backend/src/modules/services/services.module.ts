import { Body, Controller, Delete, Get, HttpCode, Injectable, Module, Param, Patch, Post } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { z } from 'zod';
import type { Service } from '../../generated/prisma/client.js';
import { ReqLocale } from '../../common/decorators/locale.decorator.js';
import { RequireFeature } from '../../common/guards/feature.guard.js';
import { SortableCrudService } from '../../common/services/sortable-crud.service.js';
import { RevalidateService } from '../../common/services/revalidate.service.js';
import { translatable, type Locale } from '../../common/types/translatable.js';
import { idParam, optionalText, reorderSchema, type ReorderBody } from '../../common/utils/schemas.js';
import { localize } from '../../common/utils/translate.js';
import { PrismaService } from '../../prisma/prisma.service.js';

const MAX_VISIBLE = 8;

const schema = z.object({
  title: translatable(100),
  description: translatable(600),
  icon: optionalText(100),
  features: z.array(translatable(100)).max(6).default([]),
  isVisible: z.boolean().default(true),
});
type ServiceBody = z.infer<typeof schema>;
const updateSchema = schema.partial();
type ServiceUpdate = z.infer<typeof updateSchema>;

/** docs/features/services.md */
@Injectable()
export class ServicesService extends SortableCrudService<Service, ServiceBody, ServiceUpdate> {
  constructor(prisma: PrismaService, revalidate: RevalidateService) {
    super(prisma, revalidate, prisma.service);
  }

  /** Public list: visible services, at most 8. */
  listPublic() {
    return this.prisma.service.findMany({ where: { isVisible: true }, orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }], take: MAX_VISIBLE });
  }
}

@Public()
@RequireFeature('services')
@Controller('public/services')
export class ServicesPublicController {
  constructor(private readonly services: ServicesService) {}

  @Get()
  async list(@ReqLocale() locale: Locale) {
    return localize(await this.services.listPublic(), locale);
  }
}

@Controller('admin/services')
export class ServicesAdminController {
  constructor(private readonly services: ServicesService) {}

  @Get()
  list() {
    return this.services.list();
  }

  @Post()
  create(@Body({ schema }) body: ServiceBody) {
    return this.services.create(body);
  }

  @Patch('reorder')
  @HttpCode(204)
  reorder(@Body({ schema: reorderSchema }) body: ReorderBody) {
    return this.services.reorder(body.ids);
  }

  @Patch(':id')
  update(@Param('id', { schema: idParam }) id: number, @Body({ schema: updateSchema }) body: ServiceUpdate) {
    return this.services.update(id, body);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', { schema: idParam }) id: number) {
    return this.services.remove(id);
  }
}

@Module({ controllers: [ServicesPublicController, ServicesAdminController], providers: [ServicesService] })
export class ServicesModule {}
