<script setup lang="ts">
/** Bento-style section heading: small label pill, big bold left-aligned title, optional subtitle. */
const props = withDefaults(defineProps<{ label?: string; heading?: string | null; subheading?: string | null; align?: 'left' | 'center' }>(), {
  align: 'left',
});
const words = computed(() => (props.heading ?? '').split(/\s+/).filter(Boolean));
</script>

<template>
  <div
    v-reveal
    class="mb-10 flex flex-col gap-3"
    :class="align === 'center' ? 'items-center text-center' : 'sm:flex-row sm:items-end sm:justify-between'"
  >
    <div class="space-y-3">
      <span v-if="label" class="glass inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold tracking-wider text-primary uppercase">
        <Icon name="lucide:sparkle" class="size-3.5" />{{ label }}
      </span>
      <!-- each word rises out of a mask when the heading scrolls into view -->
      <h2 class="text-4xl font-extrabold tracking-tight text-text sm:text-5xl" :aria-label="heading ?? undefined">
        <template v-for="(word, i) in words" :key="i"><span class="reveal-mask" aria-hidden="true"><span class="reveal-word" :style="{ '--i': i }">{{ word }}</span></span>{{ ' ' }}</template>
      </h2>
    </div>
    <p v-if="subheading" class="max-w-md text-muted" :class="align === 'left' && 'sm:text-right'">{{ subheading }}</p>
  </div>
</template>
