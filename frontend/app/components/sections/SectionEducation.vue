<script setup lang="ts">
import type { Education, PortalSection } from '~/types/api';

/** Education as editorial rows: years on the left, title, school and links on the right. */
defineProps<{ section: PortalSection<{ label?: string }> }>();
const { data: items } = await usePublicData<Education[]>('educations', '/public/educations');

const icons = { DEGREE: 'lucide:graduation-cap', CERTIFICATE: 'lucide:award', COURSE: 'lucide:book-open' } as const;

function dates(e: Education) {
  if (e.type === 'CERTIFICATE') return [e.issueDate && `Issued ${formatMonthYear(e.issueDate)}`, e.expiryDate && `Expires ${formatMonthYear(e.expiryDate)}`].filter(Boolean).join(' · ');
  // Study periods are shown by year ("2019 – 2023"), as on a CV.
  const year = (d: string | null) => formatDate(d, { year: 'numeric' });
  return [year(e.startDate), e.endDate ? year(e.endDate) : e.startDate ? 'Present' : ''].filter(Boolean).join(' — ');
}
const expired = (e: Education) => !!e.expiryDate && new Date(e.expiryDate) < new Date();
</script>

<template>
  <section id="education" class="mx-auto max-w-6xl px-4 py-24 sm:px-6">
    <PortalSectionHeading :label="section.content.label" :heading="section.heading" :subheading="section.subheading" />
    <ol class="border-b border-border">
      <PortalListRow v-for="(e, i) in items ?? []" :key="e.id" :index="i">
        <template #aside>
          <span class="block">{{ dates(e) }}</span>
          <UiBadge v-if="expired(e)" color="warning" class="mt-2">Expired</UiBadge>
        </template>
        <h3 class="flex items-start gap-3 text-2xl font-bold tracking-tight text-text">
          <Icon :name="icons[e.type]" class="mt-1 size-6 shrink-0 text-primary" aria-hidden="true" />{{ e.title }}
        </h3>
        <p class="mt-1 text-primary">{{ e.institution }}<span v-if="e.field" class="text-muted"> · {{ e.field }}</span></p>
        <p v-if="e.description" class="mt-3 max-w-3xl text-muted">{{ e.description }}</p>
        <div v-if="e.credentialUrl || e.attachment" class="mt-4 flex flex-wrap gap-5 text-sm">
          <a v-if="e.credentialUrl" :href="e.credentialUrl" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1.5 text-primary hover:underline">
            <Icon name="lucide:badge-check" class="size-4" /> Credential
          </a>
          <a v-if="e.attachment" :href="e.attachment.url" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1.5 text-primary hover:underline">
            <Icon name="lucide:file-text" class="size-4" /> View file
          </a>
        </div>
      </PortalListRow>
    </ol>
  </section>
</template>
