import type { Locale } from '../types/translatable.js';

function isTranslatable(value: unknown): value is { en: string; km?: string } {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const keys = Object.keys(value);
  return (
    keys.length > 0 &&
    keys.every((k) => k === 'en' || k === 'km') &&
    typeof (value as Record<string, unknown>).en === 'string'
  );
}

/** One language of a translatable field, falling back to English. */
export function pick(field: unknown, locale: Locale): string {
  if (!isTranslatable(field)) return typeof field === 'string' ? field : '';
  return (locale !== 'en' && field[locale]) || field.en;
}

/**
 * Deeply replaces every `{ en, km }` object with the string for `locale`, so public
 * endpoints return plain strings and the portal never handles the JSON shape.
 */
export function localize<T>(value: T, locale: Locale): T {
  if (Array.isArray(value)) return value.map((v) => localize(v, locale)) as T;
  if (value instanceof Date || value === null || typeof value !== 'object') return value;
  if (isTranslatable(value)) return pick(value, locale) as T;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value)) out[k] = localize(v, locale);
  return out as T;
}
