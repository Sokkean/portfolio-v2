import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { ReqLocale } from '../../common/decorators/locale.decorator.js';
import { RequireFeature } from '../../common/guards/feature.guard.js';
import type { Locale } from '../../common/types/translatable.js';
import { idParam, reorderSchema, type ReorderBody } from '../../common/utils/schemas.js';
import { localize } from '../../common/utils/translate.js';
import {
  type ExperienceBody,
  experienceSchema,
  ExperiencesService,
  type ExperienceUpdate,
  experienceUpdateSchema,
} from './experiences.service.js';

@Public()
@RequireFeature('experience')
@Controller('public/experiences')
export class ExperiencesPublicController {
  constructor(private readonly experiences: ExperiencesService) {}

  @Get()
  async list(@ReqLocale() locale: Locale) {
    return localize(await this.experiences.listPublic(), locale);
  }
}

@Controller('admin/experiences')
export class ExperiencesAdminController {
  constructor(private readonly experiences: ExperiencesService) {}

  @Get()
  list() {
    return this.experiences.list();
  }

  @Get(':id')
  get(@Param('id', { schema: idParam }) id: number) {
    return this.experiences.findOne(id);
  }

  @Post()
  create(@Body({ schema: experienceSchema }) body: ExperienceBody) {
    return this.experiences.create(body);
  }

  @Patch('reorder')
  @HttpCode(204)
  reorder(@Body({ schema: reorderSchema }) body: ReorderBody) {
    return this.experiences.reorder(body.ids);
  }

  @Patch(':id')
  update(@Param('id', { schema: idParam }) id: number, @Body({ schema: experienceUpdateSchema }) body: ExperienceUpdate) {
    return this.experiences.update(id, body);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', { schema: idParam }) id: number) {
    return this.experiences.remove(id);
  }
}
