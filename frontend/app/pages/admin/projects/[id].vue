<script setup lang="ts">
import type { ContentStatus, Media, Tag, Translatable } from '~/types/api';

/** Create (`/admin/projects/new`) or edit a project (docs/features/projects.md). */
definePageMeta({ layout: 'admin' });

interface AdminProject {
  id: number;
  title: Translatable;
  slug: string;
  summary: Translatable;
  content: Translatable | null;
  categoryId: number | null;
  thumbnail: Media | null;
  thumbnailId: number | null;
  images: Media[];
  imageIds: number[];
  tagIds: number[];
  demoUrl: string | null;
  repoUrl: string | null;
  isFeatured: boolean;
  status: ContentStatus;
  publishedAt: string | null;
}

const route = useRoute();
const api = useApi();
const toast = useToast();
const isNew = computed(() => route.params.id === 'new');
const id = computed(() => Number(route.params.id));

const project = ref<AdminProject | null>(null);
const categories = ref<{ id: number; name: Translatable }[]>([]);
const tags = ref<Tag[]>([]);
const gallery = ref<Media[]>([]);
const saving = ref(false);
const newTag = ref('');
const scheduleAt = ref('');

const draft = ref({
  title: { en: '' } as Translatable,
  slug: '',
  summary: { en: '' } as Translatable,
  content: { en: '' } as Translatable,
  categoryId: null as number | null,
  thumbnailId: null as number | null,
  tagIds: [] as number[],
  demoUrl: '',
  repoUrl: '',
  isFeatured: false,
});

async function load() {
  [categories.value, tags.value] = await Promise.all([api.get<typeof categories.value>('/admin/project-categories'), api.get<Tag[]>('/admin/tags')]);
  if (isNew.value) return;
  const p = await api.get<AdminProject>(`/admin/projects/${id.value}`);
  project.value = p;
  gallery.value = p.images;
  Object.assign(draft.value, {
    title: { ...p.title },
    slug: p.slug,
    summary: { ...p.summary },
    content: { en: p.content?.en ?? '' },
    categoryId: p.categoryId,
    thumbnailId: p.thumbnailId,
    tagIds: [...p.tagIds],
    demoUrl: p.demoUrl ?? '',
    repoUrl: p.repoUrl ?? '',
    isFeatured: p.isFeatured,
  });
}

function body() {
  return {
    ...draft.value,
    slug: draft.value.slug || undefined,
    content: draft.value.content.en ? draft.value.content : null,
    imageIds: gallery.value.map((m) => m.id),
  };
}

async function save() {
  saving.value = true;
  try {
    if (isNew.value) {
      const created = await api.post<AdminProject>('/admin/projects', body());
      toast.success('Project created as draft');
      await navigateTo(`/admin/projects/${created.id}`, { replace: true });
    } else {
      project.value = await api.patch<AdminProject>(`/admin/projects/${id.value}`, body());
      draft.value.slug = project.value.slug;
      toast.success('Saved');
    }
  } catch (error) {
    toast.error(apiErrorMessage(error));
  } finally {
    saving.value = false;
  }
}

async function setStatus(status: ContentStatus) {
  try {
    project.value = await api.patch<AdminProject>(`/admin/projects/${id.value}/status`, {
      status,
      ...(status === 'SCHEDULED' && { publishedAt: new Date(scheduleAt.value).toISOString() }),
    });
    toast.success(`Status: ${status.toLowerCase()}`);
  } catch (error) {
    toast.error(apiErrorMessage(error));
  }
}

async function addTag() {
  const name = newTag.value.trim();
  if (!name) return;
  try {
    const tag = await api.post<Tag>('/admin/tags', { name });
    tags.value = [...tags.value, tag].sort((a, b) => a.name.localeCompare(b.name));
    draft.value.tagIds.push(tag.id);
    newTag.value = '';
  } catch (error) {
    toast.error(apiErrorMessage(error));
  }
}

function toggleTag(tagId: number) {
  draft.value.tagIds = draft.value.tagIds.includes(tagId) ? draft.value.tagIds.filter((t) => t !== tagId) : [...draft.value.tagIds, tagId];
}

const galleryUpload = ref<number | null>(null);
function onGalleryUpload(media: Media) {
  if (gallery.value.length >= 10) return toast.error('Gallery maximum is 10 images');
  gallery.value = [...gallery.value, media];
  galleryUpload.value = null;
}

onMounted(() => load().catch((e) => toast.error(apiErrorMessage(e))));
</script>

<template>
  <div class="space-y-6">
    <AdminPageHeader :title="isNew ? 'New project' : draft.title.en || 'Edit project'">
      <UiButton variant="ghost" icon="lucide:arrow-left" to="/admin/projects">Back</UiButton>
      <UiButton v-if="project?.status === 'PUBLISHED'" variant="secondary" icon="lucide:external-link" :href="`/projects/${project.slug}`" external>View</UiButton>
      <UiButton icon="lucide:save" :loading="saving" @click="save">{{ isNew ? 'Create draft' : 'Save' }}</UiButton>
    </AdminPageHeader>

    <form class="grid gap-6 lg:grid-cols-[1.6fr_1fr]" @submit.prevent="save">
      <div class="space-y-6">
        <AdminCard title="Content">
          <div class="space-y-4">
            <UiInput v-model="draft.title.en" label="Title" required :maxlength="150" />
            <UiInput v-model="draft.slug" label="URL slug" placeholder="generated from the title" hint="Changing it keeps the old link working (redirect)." />
            <UiInput v-model="draft.summary.en" label="Summary" textarea :rows="3" required :maxlength="500" hint="Shown on cards (max 500 characters)" />
            <UiInput v-model="draft.content.en" label="Details (Markdown)" textarea :rows="14" hint="## Heading, **bold**, - lists, [link](https://…)" />
          </div>
        </AdminCard>
        <AdminCard title="Gallery" description="Up to 10 screenshots.">
          <div class="grid grid-cols-3 gap-3 sm:grid-cols-4">
            <div v-for="(img, i) in gallery" :key="img.id" class="group relative aspect-video overflow-hidden rounded-lg bg-text/5">
              <img :src="img.thumbnailUrl ?? img.url" alt="" class="size-full object-cover" />
              <button type="button" class="absolute top-1 right-1 rounded-md bg-black/60 p-1 text-white opacity-0 group-hover:opacity-100" aria-label="Remove" @click="gallery.splice(i, 1)">
                <Icon name="lucide:x" class="size-3.5" />
              </button>
            </div>
          </div>
          <AdminMediaInput v-model="galleryUpload" class="mt-4" label="Add image" @uploaded="onGalleryUpload" />
        </AdminCard>
      </div>

      <div class="space-y-6">
        <AdminCard v-if="project" title="Status">
          <div class="space-y-3">
            <p class="text-sm text-muted">
              Current: <UiBadge :color="project.status === 'PUBLISHED' ? 'success' : 'muted'">{{ project.status }}</UiBadge>
              <span v-if="project.publishedAt" class="block pt-1 text-xs">Publish date: {{ formatDate(project.publishedAt, { dateStyle: 'medium', timeStyle: 'short' }) }}</span>
            </p>
            <div class="flex flex-wrap gap-2">
              <UiButton v-if="project.status !== 'PUBLISHED'" size="sm" icon="lucide:rocket" @click="setStatus('PUBLISHED')">Publish</UiButton>
              <UiButton v-if="project.status !== 'DRAFT'" size="sm" variant="secondary" @click="setStatus('DRAFT')">Unpublish</UiButton>
              <UiButton v-if="project.status !== 'ARCHIVED'" size="sm" variant="ghost" @click="setStatus('ARCHIVED')">Archive</UiButton>
            </div>
            <div class="flex items-end gap-2 border-t border-border pt-3">
              <UiInput v-model="scheduleAt" class="flex-1" label="Schedule" type="datetime-local" />
              <UiButton size="sm" variant="secondary" :disabled="!scheduleAt" @click="setStatus('SCHEDULED')">Schedule</UiButton>
            </div>
          </div>
        </AdminCard>
        <p v-else class="rounded-xl border border-dashed border-border p-4 text-sm text-muted">New projects are saved as drafts. Publish after adding a thumbnail and tags.</p>

        <AdminCard title="Thumbnail">
          <AdminMediaInput v-model="draft.thumbnailId" :preview="project?.thumbnail" hint="16:10 works best" />
        </AdminCard>

        <AdminCard title="Details">
          <div class="space-y-4">
            <UiInput
              v-model="draft.categoryId"
              label="Category"
              :options="[{ value: null, label: 'None' }, ...categories.map((c) => ({ value: c.id, label: c.name.en }))]"
            />
            <UiInput v-model="draft.demoUrl" label="Live demo URL" type="url" />
            <UiInput v-model="draft.repoUrl" label="Source code URL" type="url" />
            <UiSwitch v-model="draft.isFeatured" label="Featured" hint="Shown on the home page (max 6)" />
          </div>
        </AdminCard>

        <AdminCard title="Tech stack tags">
          <div class="flex flex-wrap gap-2">
            <button
              v-for="tag in tags"
              :key="tag.id"
              type="button"
              class="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm transition"
              :class="draft.tagIds.includes(tag.id) ? 'border-primary bg-primary/15 text-primary' : 'border-border text-muted hover:text-text'"
              @click="toggleTag(tag.id)"
            >
              <Icon v-if="tag.icon" :name="tag.icon" class="size-4" />{{ tag.name }}
            </button>
          </div>
          <div class="mt-4 flex gap-2">
            <UiInput v-model="newTag" class="flex-1" placeholder="New tag, e.g. Redis" @keydown.enter.prevent="addTag" />
            <UiButton variant="secondary" icon="lucide:plus" @click="addTag">Add</UiButton>
          </div>
        </AdminCard>
      </div>
    </form>
  </div>
</template>
