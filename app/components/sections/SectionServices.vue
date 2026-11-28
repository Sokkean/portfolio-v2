<script setup lang="ts">
import type { PortalSection, Service } from '~/types/api';

defineProps<{ section: PortalSection<{ label?: string; ctaLabel?: string }> }>();
const { data: services } = await usePublicData<Service[]>('services', '/public/services');
</script>

<template>
  <section id="services" class="mx-auto max-w-6xl px-4 py-24 sm:px-6">
    <PortalSectionHeading :label="section.content.label" :heading="section.heading" :subheading="section.subheading" />
    <div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      <article
        v-for="(s, i) in services ?? []"
        :key="s.id"
        v-reveal:flip="i"
        class="group glass glass-highlight card-hover flex flex-col gap-4 rounded-2xl p-6"
      >
        <span class="grid size-12 place-items-center rounded-xl bg-primary/15 text-primary transition group-hover:scale-110">
          <Icon :name="s.icon || 'lucide:sparkles'" class="size-6" />
        </span>
        <h3 class="text-lg font-semibold text-text">{{ s.title }}</h3>
        <p class="text-sm text-muted">{{ s.description }}</p>
        <ul v-if="s.features.length" class="space-y-1.5 text-sm text-muted">
          <li v-for="f in s.features" :key="f" class="flex items-center gap-2"><Icon name="lucide:check" class="size-4 text-primary" />{{ f }}</li>
        </ul>
        <UiButton class="mt-auto self-start" size="sm" variant="secondary" :to="`/contact?subject=${encodeURIComponent(s.title)}`" icon="lucide:arrow-right" icon-position="right">
          {{ section.content.ctaLabel || 'Get a quote' }}
        </UiButton>
      </article>
    </div>
  </section>
</template>
