<script setup lang="ts">
import type { Experience, PortalSection } from '~/types/api';

/** Experience as editorial rows: dates and duration on the left, role, company and details on the right. */
defineProps<{ section: PortalSection<{ label?: string }> }>();
const { data: experiences } = await usePublicData<Experience[]>('experiences', '/public/experiences');
</script>

<template>
  <section id="experience" class="mx-auto max-w-6xl px-4 py-24 sm:px-6">
    <PortalSectionHeading :label="section.content.label" :heading="section.heading" :subheading="section.subheading" />
    <ol class="border-b border-border">
      <PortalListRow v-for="(job, i) in experiences ?? []" :key="job.id" :index="i">
        <template #aside>
          <span class="block">{{ formatMonthYear(job.startDate) }} — {{ job.isCurrent ? 'Present' : formatMonthYear(job.endDate) }}</span>
          <span class="block opacity-70">{{ formatDuration(job.startDate, job.endDate) }}</span>
          <span v-if="job.isCurrent" class="mt-3 inline-flex items-center gap-2 tracking-wider text-primary">
            <span class="size-1.5 animate-pulse rounded-full bg-primary" aria-hidden="true" /> Now
          </span>
        </template>
        <h3 class="text-2xl font-bold tracking-tight text-text">{{ job.position }}</h3>
        <p class="mt-1 text-primary">
          <a v-if="job.companyUrl" :href="job.companyUrl" target="_blank" rel="noopener noreferrer" class="hover:underline">{{ job.company }}</a>
          <span v-else>{{ job.company }}</span>
          <span class="text-muted">
            <span v-if="job.location"> · {{ job.location }}</span>
            <span v-if="job.employmentType"> · {{ job.employmentType }}</span>
          </span>
        </p>
        <p v-if="job.description" class="mt-4 max-w-3xl leading-relaxed whitespace-pre-line text-muted">{{ job.description }}</p>
      </PortalListRow>
    </ol>
  </section>
</template>
