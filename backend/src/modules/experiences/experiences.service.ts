import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import type { Experience } from '../../generated/prisma/client.js';
import { SortableCrudService } from '../../common/services/sortable-crud.service.js';
import { RevalidateService } from '../../common/services/revalidate.service.js';
import { optionalTranslatable, translatable } from '../../common/types/translatable.js';
import { optionalText, optionalUrl } from '../../common/utils/schemas.js';
import { PrismaService } from '../../prisma/prisma.service.js';

const baseSchema = z.object({
  company: z.string().trim().min(1).max(120),
  companyUrl: optionalUrl,
  position: translatable(120),
  location: optionalText(120),
  employmentType: optionalText(50),
  startDate: z.coerce.date(),
  endDate: z.coerce.date().nullable().default(null),
  isCurrent: z.boolean().default(false),
  description: optionalTranslatable(5000).nullable().default(null),
  isVisible: z.boolean().default(true),
});

/** End after start; a current job has no end date. */
const datesRule = <T extends { startDate?: Date; endDate?: Date | null; isCurrent?: boolean }>(v: T) =>
  !(v.endDate && v.startDate && v.endDate < v.startDate) && !(v.isCurrent && v.endDate);

export const experienceSchema = baseSchema.refine(datesRule, {
  message: 'End date must be after start date, and a current job has no end date',
});
export type ExperienceBody = z.infer<typeof experienceSchema>;
export const experienceUpdateSchema = baseSchema.partial().refine(datesRule, {
  message: 'End date must be after start date, and a current job has no end date',
});
export type ExperienceUpdate = z.infer<typeof experienceUpdateSchema>;

/** docs/features/experience.md */
@Injectable()
export class ExperiencesService extends SortableCrudService<Experience, ExperienceBody, ExperienceUpdate> {
  constructor(prisma: PrismaService, revalidate: RevalidateService) {
    super(prisma, revalidate, prisma.experience);
  }

  /** Public timeline: current job first, then the admin's order, then newest. */
  listPublic() {
    return this.prisma.experience.findMany({
      where: { isVisible: true },
      orderBy: [{ isCurrent: 'desc' }, { sortOrder: 'asc' }, { startDate: 'desc' }],
    });
  }
}
