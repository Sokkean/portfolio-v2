/** Constant-time string comparison (works on Node and Cloudflare Workers). */
function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/**
 * Called by the backend after the admin publishes (RevalidateService):
 * drops cached SSR pages so visitors get the new content immediately.
 */
export default defineEventHandler(async (event) => {
  const expected = useRuntimeConfig(event).revalidateSecret;
  const given = getHeader(event, 'x-revalidate-secret') ?? '';
  if (!expected || !safeEqual(given, expected)) throw createError({ statusCode: 404 });

  const storage = useStorage('cache');
  const keys = await storage.getKeys('nitro:routes');
  await Promise.all(keys.map((key) => storage.removeItem(key)));
  return { cleared: keys.length };
});
