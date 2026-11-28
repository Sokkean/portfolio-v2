<script setup lang="ts">
import type { ContentStatus, Media, Tag, Translatable } from '~/types/api';

/** Create (`/admin/posts/new`) or edit a blog post (docs/features/blog.md). */
definePageMeta({ layout: 'admin' });

interface AdminPost {
  id: number;
  title: Translatable;
  slug: string;
  excerpt: Translatable;
  content: Translatable;
  cover: Media | null;
  coverId: number | null;
  tagIds: number[];
  seoTitle: Translatable | null;
  seoDescription: Translatable | null;
  status: ContentStatus;
  publishedAt: string | null;
  readingTime: number;
}

const route = useRoute();
const api = useApi();
const toast = useToast();
const isNew = computed(() => route.params.id === 'new');
const post = ref<AdminPost | null>(null);
const tags = ref<Tag[]>([]);
const saving = ref(false);
const scheduleAt = ref('');
const newTag = ref('');
const preview = ref(false);
const draft = ref({
  title: { en: '' } as Translatable,
  slug: '',
  excerpt: { en: '' } as Translatable,
  content: { en: '' } as Translatable,
  coverId: null as number | null,
  tagIds: [] as number[],
  seoTitle: { en: '' } as Translatable,
  seoDescription: { en: '' } as Translatable,
});

async function load() {
  tags.value = await api.get<Tag[]>('/admin/tags');
  if (isNew.value) return;
  const p = await api.get<AdminPost>(`/admin/posts/${route.params.id}`);
  post.value = p;
  draft.value = {
    title: { ...p.title },
    slug: p.slug,
    excerpt: { ...p.excerpt },
    content: { ...p.content },
    coverId: p.coverId,
    tagIds: [...p.tagIds],
    seoTitle: { en: p.seoTitle?.en ?? '' },
    seoDescription: { en: p.seoDescription?.en ?? '' },
  };
}

function body() {
  const d = draft.value;
  return { ...d, slug: d.slug || undefined, seoTitle: d.seoTitle.en ? d.seoTitle : null, seoDescription: d.seoDescription.en ? d.seoDescription : null };
}

async function save() {
  saving.value = true;
  try {
    if (isNew.value) {
      const created = await api.post<AdminPost>('/admin/posts', body());
      toast.success('Post created as draft');
      await navigateTo(`/admin/posts/${created.id}`, { replace: true });
    } else {
      post.value = await api.patch<AdminPost>(`/admin/posts/${route.params.id}`, body());
      draft.value.slug = post.value.slug;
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
    post.value = await api.patch<AdminPost>(`/admin/posts/${route.params.id}/status`, {
      status,
      ...(status === 'SCHEDULED' && { publishedAt: new Date(scheduleAt.value).toISOString() }),
    });
    toast.success(`Status: ${status.toLowerCase()}`);
  } catch (error) {
    toast.error(apiErrorMessage(error));
  }
}

async function addTag() {
  if (!newTag.value.trim()) return;
  try {
    const tag = await api.post<Tag>('/admin/tags', { name: newTag.value.trim() });
    tags.value = [...tags.value, tag];
    draft.value.tagIds.push(tag.id);
    newTag.value = '';
  } catch (error) {
    toast.error(apiErrorMessage(error));
  }
}
const toggleTag = (id: number) =>
  (draft.value.tagIds = draft.value.tagIds.includes(id) ? draft.value.tagIds.filter((t) => t !== id) : [...draft.value.tagIds, id]);

onMounted(() => load().catch((e) => toast.error(apiErrorMessage(e))));
</script>

<template>
  <div class="space-y-6">
    <AdminPageHeader :title="isNew ? 'New post' : draft.title.en || 'Edit post'">
      <UiButton variant="ghost" icon="lucide:arrow-left" to="/admin/posts">Back</UiButton>
      <UiButton v-if="post?.status === 'PUBLISHED'" variant="secondary" icon="lucide:external-link" :href="`/blog/${post.slug}`" external>View</UiButton>
      <UiButton icon="lucide:save" :loading="saving" @click="save">{{ isNew ? 'Create draft' : 'Save' }}</UiButton>
    </AdminPageHeader>

    <form class="grid gap-6 lg:grid-cols-[1.6fr_1fr]" @submit.prevent="save">
      <AdminCard title="Content">
        <template #actions>
          <UiButton size="sm" variant="ghost" :icon="preview ? 'lucide:pencil' : 'lucide:eye'" @click="preview = !preview">{{ preview ? 'Edit' : 'Preview' }}</UiButton>
        </template>
        <div class="space-y-4">
          <UiInput v-model="draft.title.en" label="Title" required :maxlength="200" />
          <UiInput v-model="draft.slug" label="URL slug" placeholder="generated from the title" />
          <UiInput v-model="draft.excerpt.en" label="Excerpt" textarea :rows="2" required :maxlength="400" hint="Shown on cards and in search results" />
          <UiInput v-if="!preview" v-model="draft.content.en" label="Article (Markdown)" textarea :rows="20" required hint="## Heading, **bold**, - lists, [link](https://…), ```code```" />
          <div v-else class="prose-content min-h-64 rounded-xl border border-border p-5 whitespace-pre-wrap">{{ draft.content.en }}</div>
        </div>
      </AdminCard>

      <div class="space-y-6">
        <AdminCard v-if="post" title="Status">
          <div class="space-y-3">
            <p class="text-sm text-muted">
              <UiBadge :color="post.status === 'PUBLISHED' ? 'success' : 'muted'">{{ post.status }}</UiBadge>
              <span class="ml-2">{{ post.readingTime }} min read</span>
            </p>
            <div class="flex flex-wrap gap-2">
              <UiButton v-if="post.status !== 'PUBLISHED'" size="sm" icon="lucide:rocket" @click="setStatus('PUBLISHED')">Publish</UiButton>
              <UiButton v-if="post.status !== 'DRAFT'" size="sm" variant="secondary" @click="setStatus('DRAFT')">Unpublish</UiButton>
              <UiButton v-if="post.status !== 'ARCHIVED'" size="sm" variant="ghost" @click="setStatus('ARCHIVED')">Archive</UiButton>
            </div>
            <div class="flex items-end gap-2 border-t border-border pt-3">
              <UiInput v-model="scheduleAt" class="flex-1" label="Schedule" type="datetime-local" />
              <UiButton size="sm" variant="secondary" :disabled="!scheduleAt" @click="setStatus('SCHEDULED')">Schedule</UiButton>
            </div>
          </div>
        </AdminCard>
        <AdminCard title="Cover image">
          <AdminMediaInput v-model="draft.coverId" :preview="post?.cover" hint="16:9 works best" />
        </AdminCard>
        <AdminCard title="Tags">
          <div class="flex flex-wrap gap-2">
            <button
              v-for="tag in tags"
              :key="tag.id"
              type="button"
              class="rounded-full border px-3 py-1 text-sm transition"
              :class="draft.tagIds.includes(tag.id) ? 'border-primary bg-primary/15 text-primary' : 'border-border text-muted hover:text-text'"
              @click="toggleTag(tag.id)"
            >
              #{{ tag.name }}
            </button>
          </div>
          <div class="mt-4 flex gap-2">
            <UiInput v-model="newTag" class="flex-1" placeholder="New tag" @keydown.enter.prevent="addTag" />
            <UiButton variant="secondary" icon="lucide:plus" @click="addTag">Add</UiButton>
          </div>
        </AdminCard>
        <AdminCard title="SEO (optional)">
          <div class="space-y-4">
            <UiInput v-model="draft.seoTitle.en" label="SEO title" :maxlength="70" hint="Defaults to the title" />
            <UiInput v-model="draft.seoDescription.en" label="SEO description" textarea :rows="2" :maxlength="160" hint="Defaults to the excerpt" />
          </div>
        </AdminCard>
      </div>
    </form>
  </div>
</template>
