import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { z } from 'zod';
import { ReqLocale } from '../../common/decorators/locale.decorator.js';
import { RequireFeature } from '../../common/guards/feature.guard.js';
import type { Locale } from '../../common/types/translatable.js';
import { idParam, reorderSchema, type ReorderBody } from '../../common/utils/schemas.js';
import { localize } from '../../common/utils/translate.js';
import {
  adminListQuery,
  type AdminListQuery,
  type CategoryBody,
  categorySchema,
  type ProjectBody,
  projectSchema,
  type ProjectUpdate,
  projectUpdateSchema,
  publicListQuery,
  type PublicListQuery,
  type StatusBody,
  statusSchema,
  type TagBody,
  tagSchema,
} from './projects.schemas.js';
import { ProjectsService } from './projects.service.js';
import { TaxonomyService } from './taxonomy.service.js';

const slugParam = z.string().trim().min(1).max(120);

@Public()
@RequireFeature('projects')
@Controller('public')
export class ProjectsPublicController {
  constructor(
    private readonly projects: ProjectsService,
    private readonly taxonomy: TaxonomyService,
  ) {}

  @Get('projects')
  list(@Query({ schema: publicListQuery }) query: PublicListQuery, @ReqLocale() locale: Locale) {
    return this.projects.listPublic(query, locale);
  }

  @Get('projects/:slug')
  get(@Param('slug', { schema: slugParam }) slug: string, @ReqLocale() locale: Locale) {
    return this.projects.findPublic(slug, locale);
  }

  @Get('project-categories')
  async categories(@ReqLocale() locale: Locale) {
    return localize(await this.taxonomy.listCategories(), locale);
  }

  @Get('tags')
  tags() {
    return this.taxonomy.listTags();
  }
}

@Controller('admin')
export class ProjectsAdminController {
  constructor(
    private readonly projects: ProjectsService,
    private readonly taxonomy: TaxonomyService,
  ) {}

  @Get('projects')
  list(@Query({ schema: adminListQuery }) query: AdminListQuery) {
    return this.projects.listAdmin(query);
  }

  @Get('projects/:id')
  get(@Param('id', { schema: idParam }) id: number) {
    return this.projects.findAdmin(id);
  }

  @Post('projects')
  create(@Body({ schema: projectSchema }) body: ProjectBody) {
    return this.projects.create(body);
  }

  @Patch('projects/reorder')
  @HttpCode(204)
  reorder(@Body({ schema: reorderSchema }) body: ReorderBody) {
    return this.projects.reorder(body.ids);
  }

  @Patch('projects/:id')
  update(@Param('id', { schema: idParam }) id: number, @Body({ schema: projectUpdateSchema }) body: ProjectUpdate) {
    return this.projects.update(id, body);
  }

  @Patch('projects/:id/status')
  status(@Param('id', { schema: idParam }) id: number, @Body({ schema: statusSchema }) body: StatusBody) {
    return this.projects.changeStatus(id, body);
  }

  @Post('projects/:id/restore')
  @HttpCode(200)
  restore(@Param('id', { schema: idParam }) id: number) {
    return this.projects.restore(id);
  }

  @Delete('projects/:id')
  @HttpCode(204)
  remove(@Param('id', { schema: idParam }) id: number) {
    return this.projects.remove(id);
  }

  @Get('project-categories')
  categories() {
    return this.taxonomy.listCategories();
  }

  @Post('project-categories')
  createCategory(@Body({ schema: categorySchema }) body: CategoryBody) {
    return this.taxonomy.createCategory(body);
  }

  @Patch('project-categories/:id')
  updateCategory(@Param('id', { schema: idParam }) id: number, @Body({ schema: categorySchema }) body: CategoryBody) {
    return this.taxonomy.updateCategory(id, body);
  }

  @Delete('project-categories/:id')
  @HttpCode(204)
  removeCategory(@Param('id', { schema: idParam }) id: number) {
    return this.taxonomy.removeCategory(id);
  }

  @Get('tags')
  tags() {
    return this.taxonomy.listTags();
  }

  @Post('tags')
  createTag(@Body({ schema: tagSchema }) body: TagBody) {
    return this.taxonomy.createTag(body);
  }

  @Patch('tags/:id')
  updateTag(@Param('id', { schema: idParam }) id: number, @Body({ schema: tagSchema }) body: TagBody) {
    return this.taxonomy.updateTag(id, body);
  }

  @Delete('tags/:id')
  @HttpCode(204)
  removeTag(@Param('id', { schema: idParam }) id: number) {
    return this.taxonomy.removeTag(id);
  }
}
