<script setup lang="ts">
import type { Media, Translatable } from '~/types/api';

/** docs/features/testimonials.md */
definePageMeta({ layout: 'admin' });

interface Row { id: number; name: string; position: string | null; company: string | null; avatar: Media | null; content: Translatable; rating: number; isVisible: boolean }
const empty = () => ({ name: '', position: '', company: '', avatarId: null as number | null, content: { en: '' } as Translatable, rating: 5, isVisible: true });
type Form = ReturnType<typeof empty>;

const crud = useCrud<Row, Form>('testimonials', empty);
const preview = ref<Media | null>(null);

function edit(row: Row) {
  preview.value = row.avatar;
  crud.openEdit(row, (r) => ({ name: r.name, position: r.position ?? '', company: r.company ?? '', avatarId: r.avatar?.id ?? null, content: { ...r.content }, rating: r.rating, isVisible: r.isVisible }));
}

onMounted(crud.load);
</script>

<template>
  <div class="space-y-6">
    <AdminPageHeader title="Testimonials" description="Only approved (visible) quotes appear in the carousel.">
      <UiButton icon="lucide:plus" @click="(preview = null), crud.openCreate()">Add testimonial</UiButton>
    </AdminPageHeader>
    <AdminCard>
      <UiEmpty v-if="!crud.loading.value && !crud.items.value.length" title="No testimonials yet" />
      <ul class="divide-y divide-border">
        <AdminSortableRow
          v-for="(t, i) in crud.items.value"
          :key="t.id"
          :first="i === 0"
          :last="i === crud.items.value.length - 1"
          :hidden="!t.isVisible"
          @up="crud.move(crud.items.value, i, -1)"
          @down="crud.move(crud.items.value, i, 1)"
          @edit="edit(t)"
          @remove="crud.remove(t, t.name)"
        >
          <p class="text-sm font-medium text-text">{{ t.name }} <span class="text-amber-400">{{ '★'.repeat(t.rating) }}</span></p>
          <p class="truncate text-xs text-muted">“{{ t.content.en }}”</p>
        </AdminSortableRow>
      </ul>
    </AdminCard>

    <UiModal v-model="crud.formOpen.value" :title="crud.editingId.value ? 'Edit testimonial' : 'Add testimonial'">
      <form class="space-y-4" @submit.prevent="crud.save()">
        <div class="grid gap-4 sm:grid-cols-2">
          <UiInput v-model="crud.form.value.name" label="Name" required />
          <UiInput v-model="crud.form.value.position" label="Position" />
          <UiInput v-model="crud.form.value.company" label="Company" />
          <UiInput v-model="crud.form.value.rating" label="Rating" :options="[5, 4, 3, 2, 1].map((n) => ({ value: n, label: '★'.repeat(n) }))" />
        </div>
        <UiInput v-model="crud.form.value.content.en" label="Quote" textarea :rows="4" :maxlength="500" required />
        <AdminMediaInput v-model="crud.form.value.avatarId" :preview="preview" label="Photo (optional)" hint="Initials are shown when empty" />
        <UiSwitch v-model="crud.form.value.isVisible" label="Approved (visible on the site)" />
        <UiButton type="submit" block :loading="crud.saving.value">Save</UiButton>
      </form>
    </UiModal>
  </div>
</template>
