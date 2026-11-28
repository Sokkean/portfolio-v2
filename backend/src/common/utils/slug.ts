export function slugify(text: string): string {
  return text
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

/**
 * A slug that no other row uses: `my-api`, then `my-api-2`, `my-api-3`, ...
 * `exists` checks one candidate (excluding the row being edited).
 */
export async function generateUniqueSlug(text: string, exists: (slug: string) => Promise<boolean>): Promise<string> {
  const base = slugify(text) || 'item';
  let candidate = base;
  for (let i = 2; await exists(candidate); i++) candidate = `${base}-${i}`;
  return candidate;
}
