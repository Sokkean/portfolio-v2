import { z } from 'zod';
import { translatable } from '../../common/types/translatable.js';
import { optionalText } from '../../common/utils/schemas.js';

export const profileSchema = z.object({
  fullName: z.string().trim().min(1).max(100),
  title: translatable(150),
  bio: translatable(2000),
  avatarId: z.number().int().positive().nullable(),
  cvId: z.number().int().positive().nullable(),
  email: z.email().max(200),
  phone: optionalText(50),
  location: optionalText(100),
  yearsExperience: z.number().int().min(0).max(80).nullable(),
  availableForHire: z.boolean(),
});
export type ProfileBody = z.infer<typeof profileSchema>;

export const PLATFORMS = ['github', 'linkedin', 'facebook', 'telegram', 'x', 'youtube', 'email', 'other'] as const;

export const socialLinkSchema = z.object({
  platform: z.enum(PLATFORMS),
  url: z.string().trim().min(1).max(500),
  icon: optionalText(100),
  isVisible: z.boolean().default(true),
});
export type SocialLinkBody = z.infer<typeof socialLinkSchema>;
export const socialLinkUpdateSchema = socialLinkSchema.partial();
export type SocialLinkUpdate = z.infer<typeof socialLinkUpdateSchema>;
