<script setup lang="ts">
import type { Education, PortalSection } from '~/types/api';

defineProps<{ section: PortalSection<{ label?: string }> }>();
const { data: items } = await usePublicData<Education[]>('educations', '/public/educations');

const icons = { DEGREE: 'lucide:graduation-cap', CERTIFICATE: 'lucide:award', COURSE: 'lucide:book-open' } as const;

function dates(e: Education) {
  if (e.type === 'CERTIFICATE') return [e.issueDate && `Issued ${formatMonthYear(e.issueDate)}`, e.expiryDate && `Expires ${formatMonthYear(e.expiryDate)}`].filter(Boolean).join(' · ');
  // Study periods are shown by year ("2019 – 2023"), as on a CV.
  const year = (d: string | null) => formatDate(d, { year: 'numeric' });
  return [year(e.startDate), e.endDate ? year(e.endDate) : e.startDate ? 'Present' : ''].filter(Boolean).join(' – ');
}
const expired = (e: Education) => !!e.expiryDate && new Date(e.expiryDate) < new Date();
</script>

<template>
  <section id="education" class="mx-auto max-w-6xl px-4 py-24 sm:px-6">
    <PortalSectionHeading :label="section.content.label" :heading="section.heading" :subheading="section.subheading" />
    <div class="grid gap-5 md:grid-cols-2">
      <article v-for="(e, i) in items ?? []" :key="e.id" v-reveal:left="i" class="glass glass-highlight flex gap-4 rounded-2xl p-6">
        <span class="grid size-12 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary"><Icon :name="icons[e.type]" class="size-6" /></span>
        <div class="min-w-0 space-y-1">
          <h3 class="font-semibold text-text">{{ e.title }}</h3>
          <p class="text-sm text-primary">{{ e.institution }}<span v-if="e.field" class="text-muted"> · {{ e.field }}</span></p>
          <p class="text-xs text-muted">
            {{ dates(e) }} <UiBadge v-if="expired(e)" color="warning" class="ml-1">Expired</UiBadge>
          </p>
          <p v-if="e.description" class="pt-1 text-sm text-muted">{{ e.description }}</p>
          <div class="flex flex-wrap gap-3 pt-2 text-sm">
            <a v-if="e.credentialUrl" :href="e.credentialUrl" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 text-primary hover:underline">
              <Icon name="lucide:badge-check" class="size-4" /> Credential
            </a>
            <a v-if="e.attachment" :href="e.attachment.url" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 text-primary hover:underline">
              <Icon name="lucide:file-text" class="size-4" /> View file
            </a>
          </div>
        </div>
      </article>
    </div>
  </section>
</template>
