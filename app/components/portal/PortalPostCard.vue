<script setup lang="ts">
import type { PostCard } from '~/types/api';

defineProps<{ post: PostCard; index?: number }>();
</script>

<template>
  <article v-reveal="index" class="group glass glass-highlight card-hover flex flex-col overflow-hidden rounded-2xl">
    <NuxtLink :to="`/blog/${post.slug}`" class="relative block aspect-[16/9] overflow-hidden" :aria-label="post.title">
      <img v-if="post.cover" :src="post.cover.thumbnailUrl ?? post.cover.url" :alt="post.title" loading="lazy" class="size-full object-cover transition duration-500 group-hover:scale-105" />
      <div v-else class="grid size-full place-items-center bg-gradient-to-br from-primary/25 via-primary/5 to-transparent">
        <Icon name="lucide:notebook-pen" class="size-10 text-primary/70" />
      </div>
    </NuxtLink>
    <div class="flex flex-1 flex-col gap-2 p-5">
      <p class="text-xs text-muted">{{ formatDate(post.publishedAt) }} · {{ post.readingTime }} min read</p>
      <h3 class="text-lg font-semibold text-text"><NuxtLink :to="`/blog/${post.slug}`" class="hover:text-primary">{{ post.title }}</NuxtLink></h3>
      <p class="line-clamp-3 text-sm text-muted">{{ post.excerpt }}</p>
      <ul class="mt-auto flex flex-wrap gap-1.5 pt-2">
        <li v-for="tag in post.tags" :key="tag.id" class="glass rounded-full px-2.5 py-1 text-xs text-muted">#{{ tag.name }}</li>
      </ul>
    </div>
  </article>
</template>
