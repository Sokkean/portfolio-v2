<script setup lang="ts">
import type { Media, Translatable } from '~/types/api';

/**
 * Portal content (docs/features/portal-content.md): section texts, order and home-page
 * visibility, navbar menu, footer and page SEO. Name, title, photo and contacts live in Profile.
 */
definePageMeta({ layout: 'admin' });

interface Section { key: string; type: string; heading: Translatable | null; subheading: Translatable | null; content: Record<string, never>; isVisible: boolean }
interface NavItem { label: Translatable; href: string; icon: string | null; feature: string | null; targetBlank: boolean; isVisible: boolean }
interface Seo { pageKey: string; metaTitle: Translatable | null; metaDescription: Translatable | null; ogImageId: number | null }

const api = useApi();
const toast = useToast();
const tab = ref<'sections' | 'navigation' | 'seo'>('sections');
const sections = ref<Section[]>([]);
const features = ref<{ key: string; isActive: boolean }[]>([]);
const nav = ref<NavItem[]>([]);
const seo = ref<Seo[]>([]);
const editing = ref<Section | null>(null);
const saving = ref(false);

const SEO_PAGES = ['home', 'projects', 'blog', 'contact'];
const SECTION_FEATURE: Record<string, string> = { skills: 'skills', experience: 'experience', education: 'education', projects: 'projects', services: 'services', testimonials: 'testimonials', blog: 'blog' };
const featureOff = (key: string) => {
  const f = SECTION_FEATURE[key];
  return !!f && !features.value.find((x) => x.key === f)?.isActive;
};
const title = (key: string) => key.charAt(0).toUpperCase() + key.slice(1);

async function load() {
  [sections.value, features.value, nav.value, seo.value] = await Promise.all([
    api.get<Section[]>('/admin/portal/sections'),
    api.get<{ key: string; isActive: boolean }[]>('/admin/features'),
    api.get<NavItem[]>('/admin/portal/navigation'),
    api.get<Seo[]>('/admin/portal/seo'),
  ]);
}

async function run(fn: () => Promise<void>, ok = 'Saved') {
  saving.value = true;
  try {
    await fn();
    toast.success(ok);
  } catch (error) {
    toast.error(apiErrorMessage(error));
  } finally {
    saving.value = false;
  }
}

// Sections
const homeSections = computed(() => sections.value.filter((s) => s.key !== 'footer'));
const footer = computed(() => sections.value.find((s) => s.key === 'footer'));
const moveSection = (i: number, d: -1 | 1) =>
  run(async () => {
    const keys = homeSections.value.map((s) => s.key);
    const j = i + d;
    if (j < 0 || j >= keys.length) return;
    [keys[i], keys[j]] = [keys[j]!, keys[i]!];
    await api.patch('/admin/portal/sections/reorder', { keys: [...keys, 'footer'] });
    await load();
  }, 'Order saved');
const saveSection = (s: Section) =>
  run(async () => {
    await api.put(`/admin/portal/sections/${s.key}`, { heading: s.heading, subheading: s.subheading, content: s.content, isVisible: s.isVisible });
    editing.value = null;
    await load();
  });
const toggleSection = (s: Section) => saveSection({ ...s, isVisible: !s.isVisible });
const edit = (s: Section) => (editing.value = JSON.parse(JSON.stringify({ ...s, heading: s.heading ?? { en: '' }, subheading: s.subheading ?? { en: '' } })));

// Navigation
const addNav = () => nav.value.push({ label: { en: '' }, href: '/', icon: null, feature: null, targetBlank: false, isVisible: true });
const moveNav = (i: number, d: -1 | 1) => {
  const j = i + d;
  if (j < 0 || j >= nav.value.length) return;
  [nav.value[i], nav.value[j]] = [nav.value[j]!, nav.value[i]!];
};
const saveNav = () => run(async () => void (nav.value = await api.put<NavItem[]>('/admin/portal/navigation', { items: nav.value })));

// SEO
const seoFor = (key: string): Seo => {
  let row = seo.value.find((s) => s.pageKey === key);
  if (!row) seo.value.push((row = { pageKey: key, metaTitle: { en: '' }, metaDescription: { en: '' }, ogImageId: null }));
  row.metaTitle ??= { en: '' };
  row.metaDescription ??= { en: '' };
  return row;
};
const saveSeo = (s: Seo) =>
  run(async () => {
    await api.put(`/admin/portal/seo/${s.pageKey}`, {
      metaTitle: s.metaTitle?.en ? s.metaTitle : null,
      metaDescription: s.metaDescription?.en ? s.metaDescription : null,
      ogImageId: s.ogImageId,
    });
  });
const ogPreview = ref<Record<string, Media | null>>({});

onMounted(() => load().catch((e) => toast.error(apiErrorMessage(e))));
</script>

<template>
  <div class="space-y-6">
    <AdminPageHeader title="Portal content" description="Texts, order and menu of your public site. Changes go live when you save.">
      <UiButton variant="secondary" icon="lucide:external-link" href="/" external>View site</UiButton>
    </AdminPageHeader>

    <div class="flex gap-2 border-b border-border">
      <button
        v-for="t in [{ k: 'sections', l: 'Home sections' }, { k: 'navigation', l: 'Menu & footer' }, { k: 'seo', l: 'Page SEO' }] as const"
        :key="t.k"
        class="-mb-px border-b-2 px-4 py-2.5 text-sm font-medium transition"
        :class="tab === t.k ? 'border-primary text-primary' : 'border-transparent text-muted hover:text-text'"
        @click="tab = t.k"
      >
        {{ t.l }}
      </button>
    </div>

    <!-- Sections -->
    <AdminCard v-if="tab === 'sections'" description="Order and home-page visibility. A section of a feature that is off in Features never shows.">
      <ul class="divide-y divide-border">
        <li v-for="(s, i) in homeSections" :key="s.key" class="flex items-center gap-3 py-3">
          <div class="min-w-0 flex-1">
            <p class="text-sm font-medium text-text">{{ title(s.key) }}</p>
            <p class="truncate text-xs text-muted">{{ s.heading?.en || (s.key === 'hero' ? 'Name, title and photo come from Profile' : '') }}</p>
          </div>
          <NuxtLink v-if="featureOff(s.key)" to="/admin/features"><UiBadge color="warning"><Icon name="lucide:lock" class="size-3" />Feature off</UiBadge></NuxtLink>
          <button class="p-1.5 text-muted hover:text-text" :aria-label="s.isVisible ? 'Hide on home page' : 'Show on home page'" @click="toggleSection(s)">
            <Icon :name="s.isVisible ? 'lucide:eye' : 'lucide:eye-off'" class="size-4" />
          </button>
          <button class="p-1.5 text-muted hover:text-text disabled:opacity-30" :disabled="i === 0" aria-label="Move up" @click="moveSection(i, -1)"><Icon name="lucide:arrow-up" class="size-4" /></button>
          <button class="p-1.5 text-muted hover:text-text disabled:opacity-30" :disabled="i === homeSections.length - 1" aria-label="Move down" @click="moveSection(i, 1)"><Icon name="lucide:arrow-down" class="size-4" /></button>
          <UiButton size="sm" variant="secondary" icon="lucide:pencil" @click="edit(s)">Edit</UiButton>
        </li>
      </ul>
    </AdminCard>

    <!-- Navigation + footer -->
    <template v-if="tab === 'navigation'">
      <AdminCard title="Menu" description="Links in the navbar and footer. Links to a feature that is off are hidden automatically.">
        <template #actions><UiButton size="sm" variant="ghost" icon="lucide:plus" @click="addNav">Add link</UiButton></template>
        <div class="space-y-3">
          <div v-for="(item, i) in nav" :key="i" class="grid items-end gap-3 rounded-xl border border-border p-3 sm:grid-cols-[1fr_1fr_auto]">
            <UiInput v-model="item.label.en" label="Label" />
            <UiInput v-model="item.href" label="Link" placeholder="/#about or /projects" />
            <div class="flex items-center gap-1 pb-1">
              <button class="p-1.5 text-muted hover:text-text" aria-label="Show/hide" @click="item.isVisible = !item.isVisible"><Icon :name="item.isVisible ? 'lucide:eye' : 'lucide:eye-off'" class="size-4" /></button>
              <button class="p-1.5 text-muted hover:text-text" aria-label="Move up" @click="moveNav(i, -1)"><Icon name="lucide:arrow-up" class="size-4" /></button>
              <button class="p-1.5 text-muted hover:text-text" aria-label="Move down" @click="moveNav(i, 1)"><Icon name="lucide:arrow-down" class="size-4" /></button>
              <button class="p-1.5 text-muted hover:text-danger" aria-label="Remove" @click="nav.splice(i, 1)"><Icon name="lucide:trash-2" class="size-4" /></button>
            </div>
          </div>
        </div>
        <UiButton class="mt-4" :loading="saving" icon="lucide:save" @click="saveNav">Save menu</UiButton>
      </AdminCard>
      <AdminCard v-if="footer" title="Footer">
        <AdminContentFields v-model="footer.content" />
        <UiButton class="mt-4" :loading="saving" icon="lucide:save" @click="saveSection(footer)">Save footer</UiButton>
      </AdminCard>
    </template>

    <!-- SEO -->
    <template v-if="tab === 'seo'">
      <AdminCard v-for="key in SEO_PAGES" :key="key" :title="title(key)" description="Title and description shown on Google and when shared.">
        <div class="space-y-4">
          <UiInput v-model="seoFor(key).metaTitle!.en" label="Title" :maxlength="70" hint="Up to ~60 characters" />
          <UiInput v-model="seoFor(key).metaDescription!.en" label="Description" textarea :rows="2" :maxlength="160" hint="50–160 characters" />
          <AdminMediaInput v-model="seoFor(key).ogImageId" :preview="ogPreview[key]" label="Share image (optional)" hint="1200×630 works best" />
          <UiButton :loading="saving" icon="lucide:save" @click="saveSeo(seoFor(key))">Save</UiButton>
        </div>
      </AdminCard>
    </template>

    <UiModal :model-value="!!editing" :title="editing ? `Edit ${title(editing.key)}` : ''" size="lg" @update:model-value="editing = null">
      <form v-if="editing" class="space-y-4" @submit.prevent="saveSection(editing)">
        <template v-if="editing.key !== 'hero'">
          <UiInput v-model="editing.heading!.en" label="Heading" />
          <UiInput v-model="editing.subheading!.en" label="Subheading" />
        </template>
        <p v-else class="rounded-xl bg-primary/10 p-3 text-sm text-muted">Your name, job title and photo are edited in <NuxtLink to="/admin/profile" class="text-primary underline">Profile</NuxtLink>.</p>
        <AdminContentFields v-model="editing.content" />
        <UiSwitch v-model="editing.isVisible" label="Show on the home page" />
        <UiButton type="submit" block :loading="saving">Save section</UiButton>
      </form>
    </UiModal>
  </div>
</template>
