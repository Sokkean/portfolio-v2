<script setup lang="ts">
import type { ProjectCard } from '~/types/api';

defineProps<{ project: ProjectCard; index?: number }>();
</script>

<template>
  <article
    v-reveal="index"
    class="group glass glass-highlight card-hover flex flex-col overflow-hidden rounded-2xl"
  >
    <NuxtLink :to="`/projects/${project.slug}`" class="relative block aspect-[16/10] overflow-hidden" :aria-label="project.title">
      <img
        v-if="project.thumbnail"
        :src="project.thumbnail.thumbnailUrl ?? project.thumbnail.url"
        :alt="project.title"
        loading="lazy"
        class="size-full object-cover transition duration-500 group-hover:scale-105"
      />
      <div v-else class="grid size-full place-items-center bg-gradient-to-br from-primary/25 via-primary/5 to-transparent">
        <Icon name="lucide:code-xml" class="size-12 text-primary/70" />
      </div>
      <span class="absolute inset-0 grid place-items-center bg-bg/60 opacity-0 transition duration-300 group-hover:opacity-100">
        <span class="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-on-primary">
          View <Icon name="lucide:arrow-right" class="size-4" />
        </span>
      </span>
    </NuxtLink>
    <div class="flex flex-1 flex-col gap-3 p-5">
      <div class="flex items-center justify-between gap-2">
        <span v-if="project.category" class="text-xs font-semibold tracking-wide text-primary uppercase">{{ project.category.name }}</span>
        <div class="ml-auto flex gap-1">
          <a v-if="project.repoUrl" :href="project.repoUrl" target="_blank" rel="noopener noreferrer" class="rounded-lg p-1.5 text-muted hover:text-text" aria-label="Source code">
            <Icon name="simple-icons:github" class="size-4" />
          </a>
          <a v-if="project.demoUrl" :href="project.demoUrl" target="_blank" rel="noopener noreferrer" class="rounded-lg p-1.5 text-muted hover:text-text" aria-label="Live demo">
            <Icon name="lucide:external-link" class="size-4" />
          </a>
        </div>
      </div>
      <h3 class="text-lg font-semibold text-text">
        <NuxtLink :to="`/projects/${project.slug}`" class="hover:text-primary">{{ project.title }}</NuxtLink>
      </h3>
      <p class="line-clamp-3 text-sm text-muted">{{ project.summary }}</p>
      <ul class="mt-auto flex flex-wrap gap-1.5 pt-2">
        <li v-for="tag in project.tags" :key="tag.id" class="glass inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs text-muted">
          <Icon v-if="tag.icon" :name="tag.icon" class="size-3.5" />{{ tag.name }}
        </li>
      </ul>
    </div>
  </article>
</template>
