<script setup lang="ts">
import type { SocialLink } from '~/types/api';

defineProps<{ links: SocialLink[]; size?: 'sm' | 'md' }>();

function href(link: SocialLink) {
  return link.platform === 'email' && !link.url.startsWith('mailto:') ? `mailto:${link.url}` : link.url;
}
</script>

<template>
  <ul class="flex flex-wrap gap-2">
    <li v-for="link in links" :key="link.id">
      <a
        :href="href(link)"
        target="_blank"
        rel="noopener noreferrer"
        :aria-label="link.platform"
        class="glass-solid grid place-items-center rounded-full text-muted transition duration-200 hover:scale-110 hover:text-primary"
        :class="size === 'sm' ? 'size-9' : 'size-11'"
      >
        <Icon :name="link.icon || 'lucide:link'" :class="size === 'sm' ? 'size-4' : 'size-5'" />
      </a>
    </li>
  </ul>
</template>
