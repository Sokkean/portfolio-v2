<script setup lang="ts">
import type { Translatable } from '~/types/api';

/** docs/features/services.md */
definePageMeta({ layout: 'admin' });

interface Row { id: number; title: Translatable; description: Translatable; icon: string | null; features: Translatable[]; isVisible: boolean }
const empty = () => ({ title: { en: '' } as Translatable, description: { en: '' } as Translatable, icon: 'lucide:server', featuresText: '', isVisible: true });
type Form = ReturnType<typeof empty>;

const crud = useCrud<Row, Form>('services', empty);

function submit() {
  const { featuresText, ...f } = crud.form.value;
  const features = featuresText.split('\n').map((s) => s.trim()).filter(Boolean).slice(0, 6).map((en) => ({ en }));
  crud.save({ ...f, features });
}

onMounted(crud.load);
</script>

<template>
  <div class="space-y-6">
    <AdminPageHeader title="Services" description="What you offer (max 8 shown). Switch the section on in Features.">
      <UiButton icon="lucide:plus" @click="crud.openCreate()">Add service</UiButton>
    </AdminPageHeader>
    <AdminCard>
      <UiEmpty v-if="!crud.loading.value && !crud.items.value.length" title="No services yet" />
      <ul class="divide-y divide-border">
        <AdminSortableRow
          v-for="(s, i) in crud.items.value"
          :key="s.id"
          :first="i === 0"
          :last="i === crud.items.value.length - 1"
          :hidden="!s.isVisible"
          @up="crud.move(crud.items.value, i, -1)"
          @down="crud.move(crud.items.value, i, 1)"
          @edit="crud.openEdit(s, (r) => ({ title: { ...r.title }, description: { ...r.description }, icon: r.icon ?? '', featuresText: r.features.map((x) => x.en).join('\n'), isVisible: r.isVisible }))"
          @remove="crud.remove(s, s.title.en)"
        >
          <p class="flex items-center gap-2 text-sm font-medium text-text"><Icon :name="s.icon || 'lucide:sparkles'" class="size-4 text-primary" />{{ s.title.en }}</p>
          <p class="truncate text-xs text-muted">{{ s.description.en }}</p>
        </AdminSortableRow>
      </ul>
    </AdminCard>

    <UiModal v-model="crud.formOpen.value" :title="crud.editingId.value ? 'Edit service' : 'Add service'">
      <form class="space-y-4" @submit.prevent="submit">
        <UiInput v-model="crud.form.value.title.en" label="Title" required />
        <UiInput v-model="crud.form.value.description.en" label="Description" textarea :rows="3" required />
        <UiInput v-model="crud.form.value.icon" label="Icon" placeholder="lucide:server" hint="Iconify name, see icones.js.org" />
        <UiInput v-model="crud.form.value.featuresText" label="Bullet points (one per line, max 6)" textarea :rows="4" />
        <UiSwitch v-model="crud.form.value.isVisible" label="Visible on the site" />
        <UiButton type="submit" block :loading="crud.saving.value">Save</UiButton>
      </form>
    </UiModal>
  </div>
</template>
