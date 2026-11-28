import { Injectable } from '@nestjs/common';
import { RevalidateService } from '../../common/services/revalidate.service.js';
import { generateUniqueSlug, slugify } from '../../common/utils/slug.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { CategoryBody, TagBody } from './projects.schemas.js';

/** Project categories and tech-stack tags (docs/features/projects.md). */
@Injectable()
export class TaxonomyService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly revalidate: RevalidateService,
  ) {}

  listCategories() {
    return this.prisma.projectCategory.findMany({ orderBy: { id: 'asc' } });
  }

  async createCategory(body: CategoryBody) {
    const slug = body.slug ?? (await generateUniqueSlug(body.name.en, (s) => this.categoryExists(s)));
    return this.prisma.projectCategory.create({ data: { name: body.name, slug } });
  }

  async updateCategory(id: number, body: CategoryBody) {
    const row = await this.prisma.projectCategory.update({
      where: { id },
      data: { name: body.name, ...(body.slug && { slug: body.slug }) },
    });
    this.revalidate.all();
    return row;
  }

  async removeCategory(id: number) {
    await this.prisma.projectCategory.delete({ where: { id } });
    this.revalidate.all();
  }

  listTags() {
    return this.prisma.tag.findMany({ orderBy: { name: 'asc' } });
  }

  createTag(body: TagBody) {
    return this.prisma.tag.create({ data: { ...body, slug: slugify(body.name) } });
  }

  async updateTag(id: number, body: TagBody) {
    const row = await this.prisma.tag.update({ where: { id }, data: { ...body, slug: slugify(body.name) } });
    this.revalidate.all();
    return row;
  }

  async removeTag(id: number) {
    await this.prisma.tag.delete({ where: { id } });
    this.revalidate.all();
  }

  private async categoryExists(slug: string) {
    return (await this.prisma.projectCategory.count({ where: { slug } })) > 0;
  }
}
