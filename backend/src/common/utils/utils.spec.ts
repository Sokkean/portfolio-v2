import { safeEqual, sha256 } from './crypto.js';
import { renderMarkdown } from './markdown.js';
import { generateUniqueSlug, slugify } from './slug.js';
import { localize, pick } from './translate.js';
import { validateEnv } from '../../config/env.js';

describe('translate', () => {
  it('picks the locale and falls back to English', () => {
    expect(pick({ en: 'Hello', km: 'សួស្តី' }, 'km')).toBe('សួស្តី');
    expect(pick({ en: 'Hello' }, 'km')).toBe('Hello');
    expect(pick({ en: 'Hello', km: '' }, 'km')).toBe('Hello');
  });

  it('localizes nested objects and arrays, leaving other values alone', () => {
    const date = new Date('2026-01-01');
    const result = localize(
      { title: { en: 'T' }, tags: [{ name: 'NestJS' }], meta: { label: { en: 'L', km: 'K' } }, at: date, n: 1, none: null },
      'km',
    );
    expect(result).toEqual({ title: 'T', tags: [{ name: 'NestJS' }], meta: { label: 'K' }, at: date, n: 1, none: null });
  });

  it('does not treat other objects with an `en` key as translatable', () => {
    expect(localize({ x: { en: 'a', other: 1 } }, 'en')).toEqual({ x: { en: 'a', other: 1 } });
  });
});

describe('slug', () => {
  it('slugifies titles', () => {
    expect(slugify('  POS & Inventory API! ')).toBe('pos-inventory-api');
    expect(slugify('Café Déjà Vu')).toBe('cafe-deja-vu');
  });

  it('adds a number until the slug is free', async () => {
    const taken = new Set(['my-api', 'my-api-2']);
    expect(await generateUniqueSlug('My API', async (s) => taken.has(s))).toBe('my-api-3');
  });
});

describe('crypto', () => {
  it('hashes and compares', () => {
    expect(sha256('a')).toHaveLength(64);
    expect(safeEqual('abc', 'abc')).toBe(true);
    expect(safeEqual('abc', 'abd')).toBe(false);
    expect(safeEqual('abc', 'ab')).toBe(false);
  });
});

describe('markdown', () => {
  it('renders markdown and strips scripts and event handlers', () => {
    const html = renderMarkdown('## Hi\n\n<script>alert(1)</script><img src="x" onerror="alert(1)">[a](javascript:alert(1))');
    expect(html).toContain('<h2>Hi</h2>');
    expect(html).not.toContain('<script');
    expect(html).not.toContain('onerror');
    expect(html).not.toMatch(/href="javascript:/i);
  });
});

describe('env', () => {
  const base = {
    DATABASE_URL: 'postgresql://x',
    JWT_ACCESS_SECRET: 'x'.repeat(32),
  };

  it('treats empty values as not set', () => {
    expect(validateEnv({ ...base, ADMIN_NOTIFY_EMAIL: '' }).ADMIN_NOTIFY_EMAIL).toBeUndefined();
  });

  it('refuses a short JWT secret', () => {
    expect(() => validateEnv({ ...base, JWT_ACCESS_SECRET: 'short' })).toThrow(/JWT_ACCESS_SECRET/);
  });
});
