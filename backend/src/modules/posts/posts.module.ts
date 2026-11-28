import { Body, Controller, Delete, Get, HttpCode, Injectable, Module, NotFoundException, Param, Patch, Post, Query } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { z } from 'zod';
import { ContentStatus, Prisma } from '../../generated/prisma/client.js';
import { ReqLocale } from '../../common/decorators/locale.decorator.js';
import { RequireFeature } from '../../common/guards/feature.guard.js';
import { RevalidateService } from '../../common/services/revalidate.service.js';
import { optionalTranslatable, translatable, type Locale } from '../../common/types/translatable.js';
import { renderMarkdown } from '../../common/utils/markdown.js';
import { mapPage, paginate, paginationQuery } from '../../common/utils/paginate.js';
import { nextPublishedAt, publishedWhere } from '../../common/utils/published.js';
import { idParam } from '../../common/utils/schemas.js';
import { generateUniqueSlug } from '../../common/utils/slug.js';
import { localize, pick } from '../../common/utils/translate.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { MediaService } from '../media/media.service.js';

const STATUSES = ['DRAFT', 'PUBLISHED', 'SCHEDULED', 'ARCHIVED'] as const;
const WORDS_PER_MINUTE = 200;

const postSchema = z.object({
  title: translatable(200),
  slug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Lowercase letters, numbers and dashes only').max(80).optional(),
  excerpt: translatable(400),
  content: translatable(100_000),
  coverId: z.number().int().positive().nullable().default(null),
  tagIds: z.array(z.number().int().positive()).max(20).default([]),
  seoTitle: optionalTranslatable(70).nullable().default(null),
  seoDescription: optionalTranslatable(160).nullable().default(null),
});
type PostBody = z.infer<typeof postSchema>;
const postUpdateSchema = postSchema.partial();
type PostUpdate = z.infer<typeof postUpdateSchema>;
const statusSchema = z
  .object({ status: z.enum(STATUSES), publishedAt: z.coerce.date().optional() })
  .refine((v) => v.status !== 'SCHEDULED' || (v.publishedAt && v.publishedAt > new Date()), {
    message: 'Scheduled posts need a future publish date',
  });
const adminQuery = paginationQuery.extend({ status: z.enum([...STATUSES, 'TRASH']).optional() });
const publicQuery = paginationQuery.extend({ tag: z.string().max(80).optional(), limit: z.coerce.number().int().min(1).max(100).default(50) });

const withRelations = { cover: true, tags: { include: { tag: true } } } satisfies Prisma.PostInclude;
type PostWithRelations = Prisma.PostGetPayload<{ include: typeof withRelations }>;

/** docs/features/blog.md */
@Injectable()
export class PostsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly media: MediaService,
    private readonly revalidate: RevalidateService,
  ) {}

  async listPublic(query: z.infer<typeof publicQuery>, locale: Locale) {
    const page = await paginate<PostWithRelations, Prisma.PostFindManyArgs>(
      this.prisma.post,
      {
        where: { ...publishedWhere(), ...(query.tag && { tags: { some: { tag: { slug: query.tag } } } }) },
        include: withRelations,
        orderBy: { publishedAt: 'desc' },
      },
      query,
    );
    return mapPage(page, (p) => localize(this.card(p), locale));
  }

  async findPublic(slug: string, locale: Locale) {
    const post = await this.prisma.post.findFirst({ where: { ...publishedWhere(), slug }, include: withRelations });
    if (!post) {
      const redirect = await this.prisma.slugRedirect.findUnique({ where: { entityType_oldSlug: { entityType: 'post', oldSlug: slug } } });
      const target = redirect && (await this.prisma.post.findFirst({ where: { ...publishedWhere(), id: redirect.entityId } }));
      if (target) return { redirectTo: target.slug };
      throw new NotFoundException('Post not found');
    }
    const related = await this.prisma.post.findMany({
      where: { ...publishedWhere(), id: { not: post.id }, tags: { some: { tagId: { in: post.tags.map((t) => t.tagId) } } } },
      include: withRelations,
      take: 3,
      orderBy: { publishedAt: 'desc' },
    });
    return localize(
      {
        ...this.card(post),
        contentHtml: renderMarkdown(pick(post.content, locale)),
        seoTitle: post.seoTitle,
        seoDescription: post.seoDescription,
        related: related.map((r) => this.card(r)),
      },
      locale,
    );
  }

  listAdmin(query: z.infer<typeof adminQuery>) {
    return paginate<PostWithRelations, Prisma.PostFindManyArgs>(
      this.prisma.post,
      {
        where: {
          deletedAt: query.status === 'TRASH' ? { not: null } : null,
          ...(query.status && query.status !== 'TRASH' && { status: query.status }),
          ...(query.q && { slug: { contains: query.q.toLowerCase() } }),
        },
        include: withRelations,
        orderBy: { updatedAt: 'desc' },
      },
      query,
    ).then((page) => mapPage(page, (p) => this.admin(p)));
  }

  async findAdmin(id: number) {
    return this.admin(await this.prisma.post.findUniqueOrThrow({ where: { id }, include: withRelations }));
  }

  async create(body: PostBody) {
    await this.validateRefs(body);
    const slug = body.slug ?? (await generateUniqueSlug(body.title.en, async (s) => (await this.prisma.post.count({ where: { slug: s } })) > 0));
    const post = await this.prisma.post.create({
      data: { ...this.scalars(body), slug, tags: { create: body.tagIds.map((tagId) => ({ tagId })) } } as Prisma.PostUncheckedCreateInput,
    });
    return this.findAdmin(post.id);
  }

  async update(id: number, body: PostUpdate) {
    const current = await this.prisma.post.findUniqueOrThrow({ where: { id } });
    await this.validateRefs(body);
    await this.prisma.$transaction(async (tx) => {
      if (body.slug && body.slug !== current.slug) {
        await tx.slugRedirect.upsert({
          where: { entityType_oldSlug: { entityType: 'post', oldSlug: current.slug } },
          create: { entityType: 'post', oldSlug: current.slug, entityId: id },
          update: { entityId: id },
        });
      }
      if (body.tagIds) {
        await tx.postTag.deleteMany({ where: { postId: id } });
        await tx.postTag.createMany({ data: body.tagIds.map((tagId) => ({ postId: id, tagId })) });
      }
      await tx.post.update({ where: { id }, data: { ...this.scalars(body), ...(body.slug && { slug: body.slug }) } as Prisma.PostUncheckedUpdateInput });
    });
    this.revalidatePost(current.slug);
    return this.findAdmin(id);
  }

  async changeStatus(id: number, { status, publishedAt }: z.infer<typeof statusSchema>) {
    const post = await this.prisma.post.findUniqueOrThrow({ where: { id } });
    await this.prisma.post.update({ where: { id }, data: { status, publishedAt: nextPublishedAt(status, post.publishedAt, publishedAt) } });
    this.revalidatePost(post.slug);
    return this.findAdmin(id);
  }

  async remove(id: number) {
    const post = await this.prisma.post.update({ where: { id }, data: { deletedAt: new Date() } });
    this.revalidatePost(post.slug);
  }

  async restore(id: number) {
    await this.prisma.post.update({ where: { id }, data: { deletedAt: null } });
    return this.findAdmin(id);
  }

  async publishDue(): Promise<number> {
    const { count } = await this.prisma.post.updateMany({
      where: { status: ContentStatus.SCHEDULED, publishedAt: { lte: new Date() }, deletedAt: null },
      data: { status: ContentStatus.PUBLISHED },
    });
    if (count) this.revalidate.paths(['/', '/blog', '/blog/**']);
    return count;
  }

  private card(p: PostWithRelations) {
    return {
      id: p.id,
      slug: p.slug,
      title: p.title,
      excerpt: p.excerpt,
      cover: this.media.present(p.cover),
      tags: p.tags.map((t) => t.tag),
      readingTime: p.readingTime,
      publishedAt: p.publishedAt,
    };
  }

  private admin(p: PostWithRelations) {
    return { ...p, cover: this.media.present(p.cover), tags: p.tags.map((t) => t.tag), tagIds: p.tags.map((t) => t.tagId) };
  }

  /** Body without relations/slug; reading time computed from the English content. */
  private scalars(body: PostUpdate) {
    const { tagIds: _t, slug: _s, seoTitle, seoDescription, ...rest } = body;
    return {
      ...rest,
      ...(body.content && { readingTime: Math.max(1, Math.round(body.content.en.split(/\s+/).length / WORDS_PER_MINUTE)) }),
      ...(seoTitle !== undefined && { seoTitle: seoTitle ?? Prisma.DbNull }),
      ...(seoDescription !== undefined && { seoDescription: seoDescription ?? Prisma.DbNull }),
    };
  }

  private async validateRefs(body: PostUpdate) {
    await this.media.assertExists([body.coverId]);
    if (body.tagIds?.length) {
      const found = await this.prisma.tag.count({ where: { id: { in: body.tagIds } } });
      if (found !== new Set(body.tagIds).size) throw new NotFoundException('Unknown tag id');
    }
  }

  private revalidatePost(slug: string) {
    this.revalidate.paths(['/', '/blog', `/blog/${slug}`]);
  }
}

const slugParam = z.string().trim().min(1).max(120);

@Public()
@RequireFeature('blog')
@Controller('public/posts')
export class PostsPublicController {
  constructor(private readonly posts: PostsService) {}

  @Get()
  list(@Query({ schema: publicQuery }) query: z.infer<typeof publicQuery>, @ReqLocale() locale: Locale) {
    return this.posts.listPublic(query, locale);
  }

  @Get(':slug')
  get(@Param('slug', { schema: slugParam }) slug: string, @ReqLocale() locale: Locale) {
    return this.posts.findPublic(slug, locale);
  }
}

@Controller('admin/posts')
export class PostsAdminController {
  constructor(private readonly posts: PostsService) {}

  @Get()
  list(@Query({ schema: adminQuery }) query: z.infer<typeof adminQuery>) {
    return this.posts.listAdmin(query);
  }

  @Get(':id')
  get(@Param('id', { schema: idParam }) id: number) {
    return this.posts.findAdmin(id);
  }

  @Post()
  create(@Body({ schema: postSchema }) body: PostBody) {
    return this.posts.create(body);
  }

  @Patch(':id')
  update(@Param('id', { schema: idParam }) id: number, @Body({ schema: postUpdateSchema }) body: PostUpdate) {
    return this.posts.update(id, body);
  }

  @Patch(':id/status')
  status(@Param('id', { schema: idParam }) id: number, @Body({ schema: statusSchema }) body: z.infer<typeof statusSchema>) {
    return this.posts.changeStatus(id, body);
  }

  @Post(':id/restore')
  @HttpCode(200)
  restore(@Param('id', { schema: idParam }) id: number) {
    return this.posts.restore(id);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', { schema: idParam }) id: number) {
    return this.posts.remove(id);
  }
}

@Module({ controllers: [PostsPublicController, PostsAdminController], providers: [PostsService], exports: [PostsService] })
export class PostsModule {}
