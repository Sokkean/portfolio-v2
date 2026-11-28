<script setup lang="ts">
import type { PortalSection, ProjectCard } from '~/types/api';

/** Featured projects as large alternating showcase rows (01, 02, 03 …). */
defineProps<{ section: PortalSection<{ label?: string; viewAllLabel?: string }> }>();
/** Rows slide in from alternating sides, matching their alternating layout. */
const side = (i: number) => (i % 2 ? 'right' : 'left');
const { data: projects } = await usePublicData<ProjectCard[]>('featured-projects', '/public/projects', {
  query: { featured: 'true', limit: 6 },
});
</script>

<template>
  <section id="projects" class="mx-auto max-w-6xl px-4 py-24 sm:px-6">
    <PortalSectionHeading :label="section.content.label" :heading="section.heading" :subheading="section.subheading" />

    <div v-if="projects?.length" class="space-y-6">
      <article
        v-for="(project, i) in projects"
        :key="project.id"
        v-reveal:[side(i)]
        class="group glass glass-highlight grid items-center gap-6 overflow-hidden rounded-3xl p-4 transition duration-300 hover:border-primary/40 sm:p-6 lg:grid-cols-2 lg:gap-10"
      >
        <NuxtLink
          :to="`/projects/${project.slug}`"
          class="relative block aspect-[16/10] overflow-hidden rounded-2xl"
          :class="i % 2 === 1 && 'lg:order-2'"
          :aria-label="project.title"
        >
          <img
            v-if="project.thumbnail"
            :src="project.thumbnail.url"
            :alt="project.title"
            loading="lazy"
            class="scroll-parallax size-full object-cover transition duration-700 group-hover:scale-105"
          />
          <div v-else class="grid size-full place-items-center bg-gradient-to-br from-primary/30 via-primary/5 to-transparent">
            <Icon name="lucide:code-xml" class="size-16 text-primary/70" />
          </div>
        </NuxtLink>

        <div class="space-y-4 lg:px-2">
          <div class="flex items-center gap-3">
            <span class="font-mono text-5xl font-extrabold text-primary/25">{{ String(i + 1).padStart(2, '0') }}</span>
            <span v-if="project.category" class="glass rounded-full px-3 py-1 text-xs font-semibold tracking-wide text-primary uppercase">{{ project.category.name }}</span>
          </div>
          <h3 class="text-3xl font-extrabold tracking-tight text-text">
            <NuxtLink :to="`/projects/${project.slug}`" class="hover:text-primary">{{ project.title }}</NuxtLink>
          </h3>
          <p class="text-muted">{{ project.summary }}</p>
          <ul class="flex flex-wrap gap-2">
            <li v-for="tag in project.tags" :key="tag.id" class="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1 text-sm text-muted">
              <Icon v-if="tag.icon" :name="tag.icon" class="size-4" />{{ tag.name }}
            </li>
          </ul>
          <div class="flex flex-wrap gap-2 pt-2">
            <UiButton :to="`/projects/${project.slug}`" size="sm" icon="lucide:arrow-right" icon-position="right">View project</UiButton>
            <UiButton v-if="project.demoUrl" :href="project.demoUrl" size="sm" variant="secondary" icon="lucide:external-link">Live demo</UiButton>
            <UiButton v-if="project.repoUrl" :href="project.repoUrl" size="sm" variant="ghost" icon="simple-icons:github">Code</UiButton>
          </div>
        </div>
      </article>
    </div>
    <UiEmpty v-else icon="lucide:folder-open" title="Projects coming soon" />

    <div v-reveal class="mt-10 flex justify-center">
      <UiButton to="/projects" variant="secondary" size="lg" icon="lucide:arrow-right" icon-position="right">
        {{ section.content.viewAllLabel || 'View all projects' }}
      </UiButton>
    </div>
  </section>
</template>
