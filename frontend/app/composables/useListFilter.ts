/**
 * In-browser search + tag filter for small lists (docs/features/portal/search.md),
 * shared by Projects and Blog. Filter state lives in the URL (?q=&tag=).
 */
export function useListFilter<T extends { title: string; tags: { slug: string }[] }>(items: Ref<T[] | null | undefined>, fields: (item: T) => string[]) {
  const route = useRoute();
  const router = useRouter();
  const query = ref(String(route.query.q ?? ''));
  const tag = ref(String(route.query.tag ?? ''));

  const normalize = (s: string) => s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase();

  const filtered = computed(() => {
    const q = normalize(query.value.trim());
    return (items.value ?? []).filter(
      (item) => (!tag.value || item.tags.some((t) => t.slug === tag.value)) && (!q || fields(item).some((f) => normalize(f).includes(q))),
    );
  });

  const tags = computed(() => {
    const map = new Map<string, { slug: string; name: string; icon?: string | null; count: number }>();
    for (const item of items.value ?? []) {
      for (const t of item.tags as { slug: string; name: string; icon?: string | null }[]) {
        map.set(t.slug, { ...t, count: (map.get(t.slug)?.count ?? 0) + 1 });
      }
    }
    return [...map.values()].sort((a, b) => b.count - a.count);
  });

  watchDebounced([query, tag], () => {
    router.replace({ query: { ...route.query, q: query.value || undefined, tag: tag.value || undefined } });
  }, { debounce: 250 });

  return { query, tag, filtered, tags, clear: () => ((query.value = ''), (tag.value = '')) };
}
