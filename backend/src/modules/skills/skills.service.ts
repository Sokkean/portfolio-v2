import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import type { Skill, SkillCategory } from '../../generated/prisma/client.js';
import { SortableCrudService } from '../../common/services/sortable-crud.service.js';
import { RevalidateService } from '../../common/services/revalidate.service.js';
import { translatable } from '../../common/types/translatable.js';
import { optionalText } from '../../common/utils/schemas.js';
import { PrismaService } from '../../prisma/prisma.service.js';

export const categorySchema = z.object({ name: translatable(100) });
export type CategoryBody = z.infer<typeof categorySchema>;

export const skillSchema = z.object({
  categoryId: z.number().int().positive(),
  name: z.string().trim().min(1).max(60),
  level: z.number().int().min(0).max(100).default(80),
  icon: optionalText(100),
  isVisible: z.boolean().default(true),
});
export type SkillBody = z.infer<typeof skillSchema>;
export const skillUpdateSchema = skillSchema.partial();
export type SkillUpdate = z.infer<typeof skillUpdateSchema>;

/** docs/features/skills.md */
@Injectable()
export class SkillCategoriesService extends SortableCrudService<SkillCategory, CategoryBody, CategoryBody> {
  constructor(prisma: PrismaService, revalidate: RevalidateService) {
    super(prisma, revalidate, prisma.skillCategory);
  }

  /** Categories with their skills, in display order (public: visible skills, non-empty categories). */
  async grouped(publicOnly: boolean) {
    const categories = await this.prisma.skillCategory.findMany({
      orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
      include: {
        skills: {
          where: publicOnly ? { isVisible: true } : {},
          orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
        },
      },
    });
    return publicOnly ? categories.filter((c) => c.skills.length > 0) : categories;
  }
}

@Injectable()
export class SkillsService extends SortableCrudService<Skill, SkillBody, SkillUpdate> {
  constructor(prisma: PrismaService, revalidate: RevalidateService) {
    super(prisma, revalidate, prisma.skill);
  }
}
