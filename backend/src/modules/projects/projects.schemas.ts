import { z } from 'zod';
import { optionalTranslatable, translatable } from '../../common/types/translatable.js';
import { paginationQuery } from '../../common/utils/paginate.js';
import { optionalText, optionalUrl } from '../../common/utils/schemas.js';

export const STATUSES = ['DRAFT', 'PUBLISHED', 'SCHEDULED', 'ARCHIVED'] as const;

export const projectSchema = z.object({
  title: translatable(150),
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Lowercase letters, numbers and dashes only')
    .max(80)
    .optional(),
  summary: translatable(500),
  content: optionalTranslatable(50_000).nullable().default(null),
  categoryId: z.number().int().positive().nullable().default(null),
  thumbnailId: z.number().int().positive().nullable().default(null),
  imageIds: z.array(z.number().int().positive()).max(10).default([]),
  tagIds: z.array(z.number().int().positive()).max(20).default([]),
  demoUrl: optionalUrl,
  repoUrl: optionalUrl,
  isFeatured: z.boolean().default(false),
});
export type ProjectBody = z.infer<typeof projectSchema>;
export const projectUpdateSchema = projectSchema.partial();
export type ProjectUpdate = z.infer<typeof projectUpdateSchema>;

export const statusSchema = z
  .object({ status: z.enum(STATUSES), publishedAt: z.coerce.date().optional() })
  .refine((v) => v.status !== 'SCHEDULED' || (v.publishedAt && v.publishedAt > new Date()), {
    message: 'Scheduled projects need a future publish date',
  });
export type StatusBody = z.infer<typeof statusSchema>;

export const adminListQuery = paginationQuery.extend({
  status: z.enum([...STATUSES, 'TRASH']).optional(),
  categoryId: z.coerce.number().int().positive().optional(),
});
export type AdminListQuery = z.infer<typeof adminListQuery>;

export const publicListQuery = paginationQuery.extend({
  category: z.string().max(80).optional(),
  tag: z.string().max(80).optional(),
  featured: z.stringbool().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});
export type PublicListQuery = z.infer<typeof publicListQuery>;

export const categorySchema = z.object({ name: translatable(80), slug: optionalText(80) });
export type CategoryBody = z.infer<typeof categorySchema>;

export const tagSchema = z.object({ name: z.string().trim().min(1).max(50), icon: optionalText(100) });
export type TagBody = z.infer<typeof tagSchema>;
