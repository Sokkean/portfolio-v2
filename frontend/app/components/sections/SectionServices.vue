<script setup lang="ts">
import type { PortalSection, Service } from '~/types/api';

/** Services as numbered editorial rows: number on the left, title, description, features and a quote button on the right. */
defineProps<{ section: PortalSection<{ label?: string; ctaLabel?: string }> }>();
const { data: services } = await usePublicData<Service[]>('services', '/public/services');
</script>

<template>
  <section id="services" class="mx-auto max-w-6xl px-4 py-24 sm:px-6">
    <PortalSectionHeading :label="section.content.label" :heading="section.heading" :subheading="section.subheading" />
    <ol class="border-b border-border">
      <PortalListRow v-for="(s, i) in services ?? []" :key="s.id" :index="i">
        <template #aside>
          <span class="font-mono text-5xl font-extrabold tracking-tight text-primary/30 transition-colors duration-300 group-hover:text-primary">{{ String(i + 1).padStart(2, '0') }}</span>
        </template>
        <div class="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-center">
          <div>
            <h3 class="flex items-center gap-3 text-2xl font-bold tracking-tight text-text">
              <Icon :name="s.icon || 'lucide:sparkles'" class="size-6 text-primary" aria-hidden="true" />{{ s.title }}
            </h3>
            <p class="mt-2 max-w-2xl text-muted">{{ s.description }}</p>
            <ul v-if="s.features.length" class="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-text">
              <li v-for="f in s.features" :key="f" class="flex items-center gap-2"><Icon name="lucide:check" class="size-4 text-primary" />{{ f }}</li>
            </ul>
          </div>
          <UiButton class="self-start lg:self-center" size="sm" variant="secondary" :to="`/contact?subject=${encodeURIComponent(s.title)}`" icon="lucide:arrow-up-right" icon-position="right">
            {{ section.content.ctaLabel || 'Get a quote' }}
          </UiButton>
        </div>
      </PortalListRow>
    </ol>
  </section>
</template>
