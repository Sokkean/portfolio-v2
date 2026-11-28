import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { ContentStatus, Prisma } from '../../generated/prisma/client.js';
import { RevalidateService } from '../../common/services/revalidate.service.js';
import type { Locale } from '../../common/types/translatable.js';
import { renderMarkdown } from '../../common/utils/markdown.js';
import { mapPage, paginate } from '../../common/utils/paginate.js';
import { reorder } from '../../common/utils/reorder.js';
import { nextPublishedAt, publishedWhere } from '../../common/utils/published.js';
import { generateUniqueSlug } from '../../common/utils/slug.js';
import { localize, pick } from '../../common/utils/translate.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { MediaService } from '../media/media.service.js';
import type { AdminListQuery, ProjectBody, ProjectUpdate, PublicListQuery, StatusBody } from './projects.schemas.js';

const MAX_FEATURED = 6;

const withRelations = {
  category: true,
  thumbnail: true,
  tags: { include: { tag: true } },
  images: { include: { media: true }, orderBy: { sortOrder: 'asc' } },
} satisfies Prisma.ProjectInclude;

type ProjectWithRelations = Prisma.ProjectGetPayload<{ include: typeof withRelations }>;

/** docs/features/projects.md */
@Injectable()
export class ProjectsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly media: MediaService,
    private readonly revalidate: RevalidateService,
  ) {}

  // ── Public ────────────────────────────────────────────────────────────────

  async listPublic(query: PublicListQuery, locale: Locale) {
    const where: Prisma.ProjectWhereInput = {
      ...publishedWhere(),
      ...(query.featured !== undefined && { isFeatured: query.featured }),
      ...(query.category && { category: { slug: query.category } }),
      ...(query.tag && { tags: { some: { tag: { slug: query.tag } } } }),
    };
    const page = await paginate<ProjectWithRelations, Prisma.ProjectFindManyArgs>(
      this.prisma.project,
      { where, include: withRelations, orderBy: [{ isFeatured: 'desc' }, { sortOrder: 'asc' }, { publishedAt: 'desc' }] },
      query,
    );
    return mapPage(page, (p) => localize(this.presentCard(p), locale));
  }

  async findPublic(slug: string, locale: Locale) {
    const project = await this.prisma.project.findFirst({ where: { ...publishedWhere(), slug }, include: withRelations });
    if (!project) {
      const redirect = await this.prisma.slugRedirect.findUnique({
        where: { entityType_oldSlug: { entityType: 'project', oldSlug: slug } },
      });
      const target = redirect && (await this.prisma.project.findFirst({ where: { ...publishedWhere(), id: redirect.entityId } }));
      if (target) return { redirectTo: target.slug };
      throw new NotFoundException('Project not found');
    }
    const related = await this.prisma.project.findMany({
      where: {
        ...publishedWhere(),
        id: { not: project.id },
        tags: { some: { tagId: { in: project.tags.map((t) => t.tagId) } } },
      },
      include: withRelations,
      take: 3,
      orderBy: { publishedAt: 'desc' },
    });
    return localize(
      {
        ...this.presentCard(project),
        contentHtml: renderMarkdown(pick(project.content, locale)),
        images: project.images.map((i) => this.media.present(i.media)),
        related: related.map((p) => this.presentCard(p)),
      },
      locale,
    );
  }

  // ── Admin ─────────────────────────────────────────────────────────────────

  listAdmin(query: AdminListQuery) {
    const where: Prisma.ProjectWhereInput = {
      deletedAt: query.status === 'TRASH' ? { not: null } : null,
      ...(query.status && query.status !== 'TRASH' && { status: query.status }),
      ...(query.categoryId && { categoryId: query.categoryId }),
      ...(query.q && { slug: { contains: query.q.toLowerCase() } }),
    };
    return paginate<ProjectWithRelations, Prisma.ProjectFindManyArgs>(
      this.prisma.project,
      { where, include: withRelations, orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }] },
      query,
    ).then((page) => mapPage(page, (p) => this.presentAdmin(p)));
  }

  async findAdmin(id: number) {
    return this.presentAdmin(await this.prisma.project.findUniqueOrThrow({ where: { id }, include: withRelations }));
  }

  async create(body: ProjectBody) {
    await this.validateRefs(body);
    if (body.isFeatured) await this.assertFeaturedSlot();
    const slug = body.slug ?? (await this.uniqueSlug(body.title.en));
    const { _max } = await this.prisma.project.aggregate({ _max: { sortOrder: true } });
    const project = await this.prisma.project.create({
      data: {
        ...this.scalarData(body),
        slug,
        sortOrder: (_max.sortOrder ?? -1) + 1,
        tags: { create: body.tagIds.map((tagId) => ({ tagId })) },
        images: { create: body.imageIds.map((mediaId, sortOrder) => ({ mediaId, sortOrder })) },
      },
    });
    return this.findAdmin(project.id);
  }

  async update(id: number, body: ProjectUpdate) {
    const current = await this.prisma.project.findUniqueOrThrow({ where: { id } });
    await this.validateRefs(body);
    if (body.isFeatured && !current.isFeatured) await this.assertFeaturedSlot();

    await this.prisma.$transaction(async (tx) => {
      if (body.slug && body.slug !== current.slug) {
        await tx.slugRedirect.upsert({
          where: { entityType_oldSlug: { entityType: 'project', oldSlug: current.slug } },
          create: { entityType: 'project', oldSlug: current.slug, entityId: id },
          update: { entityId: id },
        });
      }
      if (body.tagIds) {
        await tx.projectTag.deleteMany({ where: { projectId: id } });
        await tx.projectTag.createMany({ data: body.tagIds.map((tagId) => ({ projectId: id, tagId })) });
      }
      if (body.imageIds) {
        await tx.projectImage.deleteMany({ where: { projectId: id } });
        await tx.projectImage.createMany({
          data: body.imageIds.map((mediaId, sortOrder) => ({ projectId: id, mediaId, sortOrder })),
        });
      }
      await tx.project.update({ where: { id }, data: { ...this.scalarData(body), ...(body.slug && { slug: body.slug }) } });
    });
    this.revalidateProject(current.slug);
    return this.findAdmin(id);
  }

  async changeStatus(id: number, { status, publishedAt }: StatusBody) {
    const project = await this.prisma.project.findUniqueOrThrow({ where: { id }, include: { tags: true } });
    if (status === 'PUBLISHED' || status === 'SCHEDULED') {
      const missing = [
        !project.thumbnailId && 'thumbnail',
        project.tags.length === 0 && 'at least one tag',
      ].filter(Boolean);
      if (missing.length) throw new BadRequestException(`To publish, add: ${missing.join(', ')}`);
    }
    await this.prisma.project.update({
      where: { id },
      data: {
        status,
        publishedAt: nextPublishedAt(status, project.publishedAt, publishedAt),
      },
    });
    this.revalidateProject(project.slug);
    return this.findAdmin(id);
  }

  async remove(id: number) {
    const project = await this.prisma.project.update({ where: { id }, data: { deletedAt: new Date(), isFeatured: false } });
    this.revalidateProject(project.slug);
  }

  async restore(id: number) {
    const project = await this.prisma.project.update({ where: { id }, data: { deletedAt: null } });
    this.revalidateProject(project.slug);
    return this.findAdmin(id);
  }

  async reorder(ids: number[]) {
    await reorder(this.prisma, this.prisma.project as never, ids);
    this.revalidate.all();
  }

  /** Publishes scheduled projects whose time has come (called by the cron endpoint). */
  async publishDue(): Promise<number> {
    const { count } = await this.prisma.project.updateMany({
      where: { status: ContentStatus.SCHEDULED, publishedAt: { lte: new Date() }, deletedAt: null },
      data: { status: ContentStatus.PUBLISHED },
    });
    if (count) this.revalidate.all();
    return count;
  }

  // ── Helpers ───────────────────────────────────────────────────────────────

  private presentCard(p: ProjectWithRelations) {
    return {
      id: p.id,
      slug: p.slug,
      title: p.title,
      summary: p.summary,
      category: p.category,
      tags: p.tags.map((t) => t.tag),
      thumbnail: this.media.present(p.thumbnail),
      demoUrl: p.demoUrl,
      repoUrl: p.repoUrl,
      isFeatured: p.isFeatured,
      publishedAt: p.publishedAt,
    };
  }

  private presentAdmin(p: ProjectWithRelations) {
    return {
      ...p,
      thumbnail: this.media.present(p.thumbnail),
      tags: p.tags.map((t) => t.tag),
      tagIds: p.tags.map((t) => t.tagId),
      images: p.images.map((i) => this.media.present(i.media)),
      imageIds: p.images.map((i) => i.mediaId),
    };
  }

  /** The body without relation lists and slug; `content: null` clears the content. */
  private scalarData(body: ProjectUpdate) {
    const { tagIds: _t, imageIds: _i, slug: _s, content, ...rest } = body;
    return {
      ...rest,
      ...(content !== undefined && { content: content === null ? Prisma.DbNull : content }),
    } as Omit<Prisma.ProjectUncheckedCreateInput, 'slug'>;
  }

  private async validateRefs(body: ProjectUpdate) {
    await this.media.assertExists([body.thumbnailId, ...(body.imageIds ?? [])]);
    if (body.tagIds?.length) {
      const found = await this.prisma.tag.count({ where: { id: { in: body.tagIds } } });
      if (found !== new Set(body.tagIds).size) throw new BadRequestException('Unknown tag id');
    }
  }

  private async assertFeaturedSlot() {
    const featured = await this.prisma.project.count({ where: { isFeatured: true, deletedAt: null } });
    if (featured >= MAX_FEATURED) {
      throw new ConflictException(`At most ${MAX_FEATURED} featured projects: unfeature one first`);
    }
  }

  private uniqueSlug(title: string) {
    return generateUniqueSlug(title, async (slug) => (await this.prisma.project.count({ where: { slug } })) > 0);
  }

  private revalidateProject(slug: string) {
    this.revalidate.paths(['/', '/projects', `/projects/${slug}`]);
  }
}
