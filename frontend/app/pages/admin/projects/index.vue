<script setup lang="ts">
import type { ContentStatus, Media, Paginated, Tag, Translatable } from '~/types/api';

/** docs/features/projects.md */
definePageMeta({ layout: 'admin' });

interface AdminProject {
  id: number;
  title: Translatable;
  slug: string;
  status: ContentStatus;
  isFeatured: boolean;
  thumbnail: Media | null;
  tags: Tag[];
  publishedAt: string | null;
  updatedAt: string;
  deletedAt: string | null;
}

const api = useApi();
const toast = useToast();
const { confirm } = useConfirm();
const filter = ref<'' | ContentStatus | 'TRASH'>('');
const page = ref(1);
const result = ref<Paginated<AdminProject> | null>(null);
const loading = ref(false);

async function load() {
  loading.value = true;
  try {
    result.value = await api.list<AdminProject>('/admin/projects', { page: page.value, limit: 20, status: filter.value || undefined });
  } catch (error) {
    toast.error(apiErrorMessage(error));
  } finally {
    loading.value = false;
  }
}
watch(filter, () => (page.value = 1));
watch([filter, page], load, { immediate: true });

async function remove(p: AdminProject) {
  if (!(await confirm({ title: `Move "${p.title.en}" to trash?`, message: 'You can restore it later.', confirmLabel: 'Move to trash', danger: true }))) return;
  await api.delete(`/admin/projects/${p.id}`).then(load).catch((e) => toast.error(apiErrorMessage(e)));
}
async function restore(p: AdminProject) {
  await api.post(`/admin/projects/${p.id}/restore`).then(load).catch((e) => toast.error(apiErrorMessage(e)));
}

const statusColor = (s: ContentStatus) => (({ PUBLISHED: 'success', SCHEDULED: 'primary', DRAFT: 'muted', ARCHIVED: 'warning' }) as const)[s];
</script>

<template>
  <div class="space-y-6">
    <AdminPageHeader title="Projects" description="Publish needs a thumbnail and at least one tag. Max 6 featured.">
      <UiInput
        v-model="filter"
        :options="[
          { value: '', label: 'All' },
          { value: 'PUBLISHED', label: 'Published' },
          { value: 'DRAFT', label: 'Drafts' },
          { value: 'SCHEDULED', label: 'Scheduled' },
          { value: 'ARCHIVED', label: 'Archived' },
          { value: 'TRASH', label: 'Trash' },
        ]"
      />
      <UiButton to="/admin/projects/new" icon="lucide:plus">New project</UiButton>
    </AdminPageHeader>

    <AdminCard>
      <div v-if="loading && !result" class="skeleton h-48 rounded-xl" />
      <UiEmpty v-else-if="!result?.data.length" icon="lucide:folder-open" title="No projects here" />
      <ul class="divide-y divide-border">
        <li v-for="p in result?.data" :key="p.id" class="flex items-center gap-4 py-3">
          <div class="grid size-14 shrink-0 place-items-center overflow-hidden rounded-lg bg-text/5">
            <img v-if="p.thumbnail" :src="p.thumbnail.thumbnailUrl ?? p.thumbnail.url" alt="" class="size-full object-cover" />
            <Icon v-else name="lucide:image-off" class="size-5 text-muted/50" />
          </div>
          <div class="min-w-0 flex-1">
            <NuxtLink :to="`/admin/projects/${p.id}`" class="font-medium text-text hover:text-primary">{{ p.title.en }}</NuxtLink>
            <p class="truncate text-xs text-muted">/projects/{{ p.slug }} · {{ p.tags.map((t) => t.name).join(', ') || 'no tags' }}</p>
          </div>
          <UiBadge v-if="p.isFeatured" color="primary"><Icon name="lucide:star" class="size-3" />Featured</UiBadge>
          <UiBadge :color="statusColor(p.status)">{{ p.status }}</UiBadge>
          <template v-if="p.deletedAt">
            <UiButton size="sm" variant="secondary" icon="lucide:undo-2" @click="restore(p)">Restore</UiButton>
          </template>
          <template v-else>
            <UiButton size="sm" variant="ghost" icon="lucide:pencil" :to="`/admin/projects/${p.id}`" />
            <UiButton size="sm" variant="ghost" icon="lucide:trash-2" @click="remove(p)" />
          </template>
        </li>
      </ul>
      <UiPagination v-model="page" :meta="result?.meta" class="mt-4" />
    </AdminCard>
  </div>
</template>
