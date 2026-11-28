<script setup lang="ts">
import type { Media, Translatable } from '~/types/api';

/** docs/features/education.md */
definePageMeta({ layout: 'admin' });

type Type = 'DEGREE' | 'CERTIFICATE' | 'COURSE';
interface Row {
  id: number;
  type: Type;
  institution: string;
  title: Translatable;
  field: Translatable | null;
  startDate: string | null;
  endDate: string | null;
  issueDate: string | null;
  expiryDate: string | null;
  credentialUrl: string | null;
  attachment: Media | null;
  description: Translatable | null;
  isVisible: boolean;
}
const empty = () => ({
  type: 'DEGREE' as Type,
  institution: '',
  title: { en: '' } as Translatable,
  field: { en: '' } as Translatable,
  startDate: '',
  endDate: '',
  issueDate: '',
  expiryDate: '',
  credentialUrl: '',
  attachmentId: null as number | null,
  description: { en: '' } as Translatable,
  isVisible: true,
});
type Form = ReturnType<typeof empty>;

const crud = useCrud<Row, Form>('educations', empty);
const preview = ref<Media | null>(null);
const day = (d: string | null) => (d ? d.slice(0, 10) : '');
const types = [
  { value: 'DEGREE', label: 'Degree' },
  { value: 'CERTIFICATE', label: 'Certificate' },
  { value: 'COURSE', label: 'Course' },
];

function edit(row: Row) {
  preview.value = row.attachment;
  crud.openEdit(row, (r) => ({
    type: r.type,
    institution: r.institution,
    title: { ...r.title },
    field: { en: r.field?.en ?? '' },
    startDate: day(r.startDate),
    endDate: day(r.endDate),
    issueDate: day(r.issueDate),
    expiryDate: day(r.expiryDate),
    credentialUrl: r.credentialUrl ?? '',
    attachmentId: r.attachment?.id ?? null,
    description: { en: r.description?.en ?? '' },
    isVisible: r.isVisible,
  }));
}

function submit() {
  const f = crud.form.value;
  const orNull = (v: string) => v || null;
  crud.save({
    ...f,
    field: f.field.en ? f.field : null,
    description: f.description.en ? f.description : null,
    startDate: orNull(f.startDate),
    endDate: orNull(f.endDate),
    issueDate: orNull(f.issueDate),
    expiryDate: orNull(f.expiryDate),
  });
}

onMounted(crud.load);
</script>

<template>
  <div class="space-y-6">
    <AdminPageHeader title="Education & Certificates" description="Degrees, courses and certificates. Switch the section on in Features.">
      <UiButton icon="lucide:plus" @click="(preview = null), crud.openCreate()">Add</UiButton>
    </AdminPageHeader>
    <AdminCard>
      <UiEmpty v-if="!crud.loading.value && !crud.items.value.length" title="Nothing yet" />
      <ul class="divide-y divide-border">
        <AdminSortableRow
          v-for="(e, i) in crud.items.value"
          :key="e.id"
          :first="i === 0"
          :last="i === crud.items.value.length - 1"
          :hidden="!e.isVisible"
          @up="crud.move(crud.items.value, i, -1)"
          @down="crud.move(crud.items.value, i, 1)"
          @edit="edit(e)"
          @remove="crud.remove(e, e.title.en)"
        >
          <p class="text-sm font-medium text-text">{{ e.title.en }}</p>
          <p class="text-xs text-muted">{{ e.institution }} · {{ types.find((t) => t.value === e.type)?.label }}</p>
        </AdminSortableRow>
      </ul>
    </AdminCard>

    <UiModal v-model="crud.formOpen.value" :title="crud.editingId.value ? 'Edit' : 'Add'" size="lg">
      <form class="space-y-4" @submit.prevent="submit">
        <div class="grid gap-4 sm:grid-cols-2">
          <UiInput v-model="crud.form.value.type" label="Type" :options="types" />
          <UiInput v-model="crud.form.value.institution" label="School / issuer" required />
          <UiInput v-model="crud.form.value.title.en" label="Title" placeholder="Bachelor of Computer Science" required />
          <UiInput v-model="crud.form.value.field.en" label="Field" placeholder="Software engineering" />
          <template v-if="crud.form.value.type === 'CERTIFICATE'">
            <UiInput v-model="crud.form.value.issueDate" label="Issued" type="date" />
            <UiInput v-model="crud.form.value.expiryDate" label="Expires" type="date" />
          </template>
          <template v-else>
            <UiInput v-model="crud.form.value.startDate" label="Start" type="date" />
            <UiInput v-model="crud.form.value.endDate" label="End (empty = present)" type="date" />
          </template>
          <UiInput v-model="crud.form.value.credentialUrl" label="Credential URL" type="url" class="sm:col-span-2" />
        </div>
        <UiInput v-model="crud.form.value.description.en" label="Description" textarea :rows="3" />
        <AdminMediaInput v-model="crud.form.value.attachmentId" :preview="preview" label="Attachment (optional)" accept="application/pdf,image/jpeg,image/png,image/webp" hint="Certificate PDF or image" />
        <UiSwitch v-model="crud.form.value.isVisible" label="Visible on the site" />
        <UiButton type="submit" block :loading="crud.saving.value">Save</UiButton>
      </form>
    </UiModal>
  </div>
</template>
