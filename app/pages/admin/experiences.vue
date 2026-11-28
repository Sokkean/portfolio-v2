<script setup lang="ts">
import type { Translatable } from '~/types/api';

/** docs/features/experience.md */
definePageMeta({ layout: 'admin' });

interface Experience {
  id: number;
  company: string;
  companyUrl: string | null;
  position: Translatable;
  location: string | null;
  employmentType: string | null;
  startDate: string;
  endDate: string | null;
  isCurrent: boolean;
  description: Translatable | null;
  isVisible: boolean;
}
interface Form {
  company: string;
  companyUrl: string;
  position: Translatable;
  location: string;
  employmentType: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  description: Translatable;
  isVisible: boolean;
}

const crud = useCrud<Experience, Form>('experiences', () => ({
  company: '',
  companyUrl: '',
  position: { en: '' },
  location: '',
  employmentType: 'Full-time',
  startDate: '',
  endDate: '',
  isCurrent: false,
  description: { en: '' },
  isVisible: true,
}));

const day = (d: string | null) => (d ? d.slice(0, 10) : '');
const toForm = (e: Experience): Form => ({
  company: e.company,
  companyUrl: e.companyUrl ?? '',
  position: { ...e.position },
  location: e.location ?? '',
  employmentType: e.employmentType ?? '',
  startDate: day(e.startDate),
  endDate: day(e.endDate),
  isCurrent: e.isCurrent,
  description: { en: e.description?.en ?? '' },
  isVisible: e.isVisible,
});

function submit() {
  const f = crud.form.value;
  crud.save({ ...f, endDate: f.isCurrent || !f.endDate ? null : f.endDate, description: f.description.en ? f.description : null });
}

onMounted(crud.load);
</script>

<template>
  <div class="space-y-6">
    <AdminPageHeader title="Experience" description="Your job timeline. The current job is always shown first.">
      <UiButton icon="lucide:plus" @click="crud.openCreate()">Add experience</UiButton>
    </AdminPageHeader>

    <AdminCard>
      <div v-if="crud.loading.value && !crud.items.value.length" class="skeleton h-40 rounded-xl" />
      <UiEmpty v-else-if="!crud.items.value.length" title="No experience yet" />
      <ul class="divide-y divide-border">
        <li v-for="(e, i) in crud.items.value" :key="e.id" class="flex items-center gap-3 py-3">
          <div class="min-w-0 flex-1">
            <p class="text-sm font-medium text-text">{{ e.position.en }} · {{ e.company }}</p>
            <p class="text-xs text-muted">{{ formatMonthYear(e.startDate) }} – {{ e.isCurrent ? 'Present' : formatMonthYear(e.endDate) }}</p>
          </div>
          <UiBadge v-if="e.isCurrent" color="success">Current</UiBadge>
          <UiBadge v-if="!e.isVisible">Hidden</UiBadge>
          <button class="p-1.5 text-muted hover:text-text" aria-label="Move up" @click="crud.move(crud.items.value, i, -1)"><Icon name="lucide:arrow-up" class="size-4" /></button>
          <button class="p-1.5 text-muted hover:text-text" aria-label="Move down" @click="crud.move(crud.items.value, i, 1)"><Icon name="lucide:arrow-down" class="size-4" /></button>
          <button class="p-1.5 text-muted hover:text-text" aria-label="Edit" @click="crud.openEdit(e, toForm)"><Icon name="lucide:pencil" class="size-4" /></button>
          <button class="p-1.5 text-muted hover:text-danger" aria-label="Delete" @click="crud.remove(e, e.company)"><Icon name="lucide:trash-2" class="size-4" /></button>
        </li>
      </ul>
    </AdminCard>

    <UiModal v-model="crud.formOpen.value" :title="crud.editingId.value ? 'Edit experience' : 'Add experience'" size="lg">
      <form class="space-y-4" @submit.prevent="submit">
        <div class="grid gap-4 sm:grid-cols-2">
          <UiInput v-model="crud.form.value.position.en" label="Position" required />
          <UiInput v-model="crud.form.value.company" label="Company" required />
          <UiInput v-model="crud.form.value.companyUrl" label="Company website" type="url" />
          <UiInput v-model="crud.form.value.location" label="Location" />
          <UiInput v-model="crud.form.value.employmentType" label="Type" placeholder="Full-time, Freelance…" />
          <div />
          <UiInput v-model="crud.form.value.startDate" label="Start date" type="date" required />
          <UiInput v-if="!crud.form.value.isCurrent" v-model="crud.form.value.endDate" label="End date" type="date" />
        </div>
        <UiSwitch v-model="crud.form.value.isCurrent" label="I currently work here" />
        <UiInput v-model="crud.form.value.description.en" label="Description" textarea :rows="5" />
        <UiSwitch v-model="crud.form.value.isVisible" label="Visible on the site" />
        <UiButton type="submit" block :loading="crud.saving.value">Save</UiButton>
      </form>
    </UiModal>
  </div>
</template>
