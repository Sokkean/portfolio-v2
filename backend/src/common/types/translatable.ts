import { z } from 'zod';

export const LOCALES = ['en', 'km'] as const;
export type Locale = (typeof LOCALES)[number];

/** Visitor-facing text stored per language. English is required, Khmer optional. */
export type Translatable = { en: string; km?: string };

/** Zod schema for a translatable field: `{ en: "...", km?: "..." }`. */
export const translatable = (max = 5000) =>
  z.object({
    en: z.string().trim().min(1).max(max),
    km: z.string().trim().max(max).optional(),
  });

/** Same as `translatable()` but every language may be empty (optional texts). */
export const optionalTranslatable = (max = 5000) =>
  z.object({
    en: z.string().trim().max(max).default(''),
    km: z.string().trim().max(max).optional(),
  });
