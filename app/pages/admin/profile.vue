<script setup lang="ts">
import type { Media, SocialLink, Translatable } from '~/types/api';

/** docs/features/profile.md: the single source for name, title, photo, contacts, social links. */
definePageMeta({ layout: 'admin' });

interface AdminProfile {
  fullName: string;
  title: Translatable;
  bio: Translatable;
  email: string;
  phone: string | null;
  location: string | null;
  yearsExperience: number | null;
  availableForHire: boolean;
  cvDownloadCount: number;
  avatar: Media | null;
  cv: Media | null;
  socialLinks: SocialLink[];
}

const api = useApi();
const toast = useToast();
const saving = ref(false);
const profile = ref<AdminProfile | null>(null);
const form = reactive({
  fullName: '',
  title: { en: '' } as Translatable,
  bio: { en: '' } as Translatable,
  email: '',
  phone: '' as string | null,
  location: '' as string | null,
  yearsExperience: null as number | null,
  availableForHire: true,
  avatarId: null as number | null,
  cvId: null as number | null,
});

async function load() {
  profile.value = await api.get<AdminProfile>('/admin/profile');
  const p = profile.value;
  Object.assign(form, {
    fullName: p.fullName,
    title: { ...p.title },
    bio: { ...p.bio },
    email: p.email,
    phone: p.phone,
    location: p.location,
    yearsExperience: p.yearsExperience,
    availableForHire: p.availableForHire,
    avatarId: p.avatar?.id ?? null,
    cvId: p.cv?.id ?? null,
  });
}

async function save() {
  saving.value = true;
  try {
    await api.put('/admin/profile', form);
    toast.success('Profile saved');
    await load();
  } catch (error) {
    toast.error(apiErrorMessage(error));
  } finally {
    saving.value = false;
  }
}

// Social links (shared CRUD helper)
const links = useCrud<SocialLink, { platform: string; url: string; isVisible: boolean }>('social-links', () => ({
  platform: 'github',
  url: '',
  isVisible: true,
}));
const platforms = ['github', 'linkedin', 'facebook', 'telegram', 'x', 'youtube', 'email', 'other'].map((p) => ({ value: p, label: p }));

onMounted(() => Promise.all([load(), links.load()]));
</script>

<template>
  <div class="space-y-6">
    <AdminPageHeader title="Profile & CV" description="Your name, title and photo appear in the hero, about, contact and footer.">
      <UiButton icon="lucide:save" :loading="saving" @click="save">Save profile</UiButton>
    </AdminPageHeader>

    <div v-if="!profile" class="skeleton h-96 rounded-2xl" />
    <form v-else class="grid gap-6 lg:grid-cols-[1.5fr_1fr]" @submit.prevent="save">
      <AdminCard title="Personal info">
        <div class="space-y-4">
          <UiInput v-model="form.fullName" label="Full name" required />
          <UiInput v-model="form.title.en" label="Job title" hint="Shown under your name in the hero" required />
          <UiInput v-model="form.bio.en" label="Bio" textarea :rows="5" required />
          <div class="grid gap-4 sm:grid-cols-2">
            <UiInput v-model="form.email" label="Public email" type="email" required />
            <UiInput v-model="form.phone" label="Phone" />
            <UiInput v-model="form.location" label="Location" />
            <UiInput v-model="form.yearsExperience" label="Years of experience" type="number" />
          </div>
          <UiSwitch v-model="form.availableForHire" label="Open for work" hint="Shows an 'Open for work' badge on the portal" />
        </div>
      </AdminCard>
      <div class="space-y-6">
        <AdminCard title="Photo">
          <AdminMediaInput v-model="form.avatarId" :preview="profile.avatar" hint="Square image works best (shown in the hero)" />
        </AdminCard>
        <AdminCard title="CV" :description="`Downloaded ${profile.cvDownloadCount} times`">
          <AdminMediaInput v-model="form.cvId" :preview="profile.cv" accept="application/pdf" hint="PDF, up to 5 MB" />
        </AdminCard>
      </div>
    </form>

    <AdminCard title="Social links">
      <template #actions><UiButton size="sm" icon="lucide:plus" @click="links.openCreate()">Add link</UiButton></template>
      <ul class="divide-y divide-border">
        <li v-for="(link, i) in links.items.value" :key="link.id" class="flex items-center gap-3 py-3">
          <Icon :name="link.icon || 'lucide:link'" class="size-5 text-muted" />
          <div class="min-w-0 flex-1">
            <p class="text-sm font-medium text-text capitalize">{{ link.platform }}</p>
            <p class="truncate text-xs text-muted">{{ link.url }}</p>
          </div>
          <UiBadge v-if="!link.isVisible">Hidden</UiBadge>
          <button class="p-1.5 text-muted hover:text-text" aria-label="Move up" @click="links.move(links.items.value, i, -1)"><Icon name="lucide:arrow-up" class="size-4" /></button>
          <button class="p-1.5 text-muted hover:text-text" aria-label="Move down" @click="links.move(links.items.value, i, 1)"><Icon name="lucide:arrow-down" class="size-4" /></button>
          <button class="p-1.5 text-muted hover:text-text" aria-label="Edit" @click="links.openEdit(link, (l) => ({ platform: l.platform, url: l.url, isVisible: l.isVisible }))"><Icon name="lucide:pencil" class="size-4" /></button>
          <button class="p-1.5 text-muted hover:text-danger" aria-label="Delete" @click="links.remove(link, link.platform)"><Icon name="lucide:trash-2" class="size-4" /></button>
        </li>
      </ul>
    </AdminCard>

    <UiModal v-model="links.formOpen.value" :title="links.editingId.value ? 'Edit link' : 'Add link'" size="sm">
      <form class="space-y-4" @submit.prevent="links.save()">
        <UiInput v-model="links.form.value.platform" label="Platform" :options="platforms" />
        <UiInput v-model="links.form.value.url" label="URL (or email address)" required />
        <UiSwitch v-model="links.form.value.isVisible" label="Visible on the site" />
        <UiButton type="submit" block :loading="links.saving.value">Save</UiButton>
      </form>
    </UiModal>
  </div>
</template>
