<script setup lang="ts">
import type { Experience, PortalSection } from '~/types/api';

defineProps<{ section: PortalSection<{ label?: string }> }>();
const { data: experiences } = await usePublicData<Experience[]>('experiences', '/public/experiences');
</script>

<template>
  <section id="experience" class="mx-auto max-w-6xl px-4 py-24 sm:px-6">
    <PortalSectionHeading :label="section.content.label" :heading="section.heading" :subheading="section.subheading" />
    <ol class="relative space-y-6 border-l border-border pl-8">
      <!-- the line fills with the accent color as you scroll -->
      <span class="scroll-grow-y pointer-events-none absolute top-0 -left-px h-full w-px bg-primary" aria-hidden="true" />
      <li v-for="(job, i) in experiences ?? []" :key="job.id" v-reveal:right="i" class="relative">
        <span
          class="absolute top-6 -left-[41px] grid size-5 place-items-center rounded-full border-2 border-primary bg-bg"
          aria-hidden="true"
        >
          <span v-if="job.isCurrent" class="size-2 animate-pulse rounded-full bg-primary" />
        </span>
        <div class="glass glass-highlight card-hover rounded-2xl p-6">
          <div class="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 class="text-lg font-semibold text-text">{{ job.position }}</h3>
              <p class="text-sm text-primary">
                <a v-if="job.companyUrl" :href="job.companyUrl" target="_blank" rel="noopener noreferrer" class="hover:underline">{{ job.company }}</a>
                <span v-else>{{ job.company }}</span>
                <span v-if="job.location" class="text-muted"> · {{ job.location }}</span>
              </p>
            </div>
            <div class="text-right text-xs text-muted">
              <p>{{ formatMonthYear(job.startDate) }} – {{ job.isCurrent ? 'Present' : formatMonthYear(job.endDate) }}</p>
              <p>{{ formatDuration(job.startDate, job.endDate) }}<span v-if="job.employmentType"> · {{ job.employmentType }}</span></p>
            </div>
          </div>
          <p v-if="job.description" class="mt-3 text-sm leading-relaxed whitespace-pre-line text-muted">{{ job.description }}</p>
        </div>
      </li>
    </ol>
  </section>
</template>
