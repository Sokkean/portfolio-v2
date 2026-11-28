import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { ReqLocale } from '../../common/decorators/locale.decorator.js';
import { RequireFeature } from '../../common/guards/feature.guard.js';
import type { Locale } from '../../common/types/translatable.js';
import { idParam, reorderSchema, type ReorderBody } from '../../common/utils/schemas.js';
import { localize } from '../../common/utils/translate.js';
import {
  type CategoryBody,
  categorySchema,
  SkillCategoriesService,
  type SkillBody,
  skillSchema,
  SkillsService,
  type SkillUpdate,
  skillUpdateSchema,
} from './skills.service.js';

@Public()
@RequireFeature('skills')
@Controller('public/skills')
export class SkillsPublicController {
  constructor(private readonly categories: SkillCategoriesService) {}

  @Get()
  async list(@ReqLocale() locale: Locale) {
    return localize(await this.categories.grouped(true), locale);
  }
}

@Controller('admin')
export class SkillsAdminController {
  constructor(
    private readonly categories: SkillCategoriesService,
    private readonly skills: SkillsService,
  ) {}

  @Get('skill-categories')
  listCategories() {
    return this.categories.grouped(false);
  }

  @Post('skill-categories')
  createCategory(@Body({ schema: categorySchema }) body: CategoryBody) {
    return this.categories.create(body);
  }

  @Patch('skill-categories/reorder')
  @HttpCode(204)
  reorderCategories(@Body({ schema: reorderSchema }) body: ReorderBody) {
    return this.categories.reorder(body.ids);
  }

  @Patch('skill-categories/:id')
  updateCategory(@Param('id', { schema: idParam }) id: number, @Body({ schema: categorySchema }) body: CategoryBody) {
    return this.categories.update(id, body);
  }

  @Delete('skill-categories/:id')
  @HttpCode(204)
  removeCategory(@Param('id', { schema: idParam }) id: number) {
    return this.categories.remove(id);
  }

  @Post('skills')
  createSkill(@Body({ schema: skillSchema }) body: SkillBody) {
    return this.skills.create(body);
  }

  @Patch('skills/reorder')
  @HttpCode(204)
  reorderSkills(@Body({ schema: reorderSchema }) body: ReorderBody) {
    return this.skills.reorder(body.ids);
  }

  @Patch('skills/:id')
  updateSkill(@Param('id', { schema: idParam }) id: number, @Body({ schema: skillUpdateSchema }) body: SkillUpdate) {
    return this.skills.update(id, body);
  }

  @Delete('skills/:id')
  @HttpCode(204)
  removeSkill(@Param('id', { schema: idParam }) id: number) {
    return this.skills.remove(id);
  }
}
