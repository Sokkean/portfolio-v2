import { z } from 'zod';
import { LOCALES } from '../types/translatable.js';

/** `:id` path parameter. */
export const idParam = z.coerce.number().int().positive();

/** `?locale=en|km` on public endpoints. */
export const localeQuery = z.enum(LOCALES).catch('en');

/** Body of every `PATCH .../reorder` endpoint: ids in their new order. */
export const reorderSchema = z.object({ ids: z.array(z.number().int().positive()).min(1).max(500) });
export type ReorderBody = z.infer<typeof reorderSchema>;

/** Optional URL: empty string becomes null. */
export const optionalUrl = z
  .union([z.url().max(500), z.literal('')])
  .nullish()
  .transform((v) => (v ? v : null));

/** Optional plain string: empty becomes null. */
export const optionalText = (max = 255) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((v) => (v ? v : null));
