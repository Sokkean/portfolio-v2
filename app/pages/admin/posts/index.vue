<script setup lang="ts">
import type { ContentStatus, Media, Paginated, Translatable } from '~/types/api';

/** docs/features/blog.md */
definePageMeta({ layout: 'admin' });

interface Row { id: number; title: Translatable; slug: string; status: ContentStatus; cover: Media | null; publishedAt: string | null; readingTime: number; deletedAt: string | null }

const api = useApi();
const toast = useToast();
const { confirm } = useConfirm();
const filter = ref<'' | ContentStatus | 'TRASH'>('');
const page = ref(1);
const result = ref<Paginated<Row> | null>(null);

async function load() {
  try {
    result.value = await api.list<Row>('/admin/posts', { page: page.value, limit: 20, status: filter.value || undefined });
  } catch (error) {
    toast.error(apiErrorMessage(error));
  }
}
watch(filter, () => (page.value = 1));
watch([filter, page], load, { immediate: true });

async function remove(p: Row) {
  if (!(await confirm({ title: `Move "${p.title.en}" to trash?`, confirmLabel: 'Move to trash', danger: true }))) return;
  await api.delete(`/admin/posts/${p.id}`).then(load).catch((e) => toast.error(apiErrorMessage(e)));
}
const restore = (p: Row) => api.post(`/admin/posts/${p.id}/restore`).then(load).catch((e) => toast.error(apiErrorMessage(e)));
const color = (s: ContentStatus) => (({ PUBLISHED: 'success', SCHEDULED: 'primary', DRAFT: 'muted', ARCHIVED: 'warning' }) as const)[s];
</script>

<template>
  <div class="space-y-6">
    <AdminPageHeader title="Blog" description="Articles in Markdown. Switch the blog on in Features when you're ready.">
      <UiInput
        v-model="filter"
        :options="[
          { value: '', label: 'All' },
          { value: 'PUBLISHED', label: 'Published' },
          { value: 'DRAFT', label: 'Drafts' },
          { value: 'SCHEDULED', label: 'Scheduled' },
          { value: 'TRASH', label: 'Trash' },
        ]"
      />
      <UiButton to="/admin/posts/new" icon="lucide:plus">New post</UiButton>
    </AdminPageHeader>
    <AdminCard>
      <UiEmpty v-if="result && !result.data.length" icon="lucide:notebook-pen" title="No posts here" />
      <ul class="divide-y divide-border">
        <li v-for="p in result?.data" :key="p.id" class="flex items-center gap-4 py-3">
          <div class="grid size-14 shrink-0 place-items-center overflow-hidden rounded-lg bg-text/5">
            <img v-if="p.cover" :src="p.cover.thumbnailUrl ?? p.cover.url" alt="" class="size-full object-cover" />
            <Icon v-else name="lucide:notebook-pen" class="size-5 text-muted/50" />
          </div>
          <div class="min-w-0 flex-1">
            <NuxtLink :to="`/admin/posts/${p.id}`" class="font-medium text-text hover:text-primary">{{ p.title.en }}</NuxtLink>
            <p class="truncate text-xs text-muted">/blog/{{ p.slug }} · {{ p.readingTime }} min read</p>
          </div>
          <UiBadge :color="color(p.status)">{{ p.status }}</UiBadge>
          <UiButton v-if="p.deletedAt" size="sm" variant="secondary" icon="lucide:undo-2" @click="restore(p)">Restore</UiButton>
          <template v-else>
            <UiButton size="sm" variant="ghost" icon="lucide:pencil" :to="`/admin/posts/${p.id}`" />
            <UiButton size="sm" variant="ghost" icon="lucide:trash-2" @click="remove(p)" />
          </template>
        </li>
      </ul>
      <UiPagination v-model="page" :meta="result?.meta" class="mt-4" />
    </AdminCard>
  </div>
</template>
