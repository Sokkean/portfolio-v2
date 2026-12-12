<script setup lang="ts">
/** Editorial section heading: accent line + mono label, big bold title, optional subtitle on the right. */
const props = withDefaults(defineProps<{ label?: string; heading?: string | null; subheading?: string | null; align?: 'left' | 'center' }>(), {
  align: 'left',
});
const words = computed(() => (props.heading ?? '').split(/\s+/).filter(Boolean));
</script>

<template>
  <div v-reveal class="mb-12 flex flex-col gap-4" :class="align === 'center' ? 'items-center text-center' : 'md:flex-row md:items-end md:justify-between'">
    <div>
      <p v-if="label" class="mb-4 flex items-center gap-3 font-mono text-xs font-medium tracking-[0.25em] text-primary uppercase" :class="align === 'center' && 'justify-center'">
        <span class="h-px w-10 bg-primary" aria-hidden="true" />{{ label }}
      </p>
      <!-- each word rises out of a mask when the heading scrolls into view -->
      <h2 class="text-4xl font-extrabold tracking-tight text-text sm:text-6xl" :aria-label="heading ?? undefined">
        <template v-for="(word, i) in words" :key="i"><span class="reveal-mask" aria-hidden="true"><span class="reveal-word" :style="{ '--i': i }">{{ word }}</span></span>{{ ' ' }}</template>
      </h2>
    </div>
    <p v-if="subheading" class="max-w-sm text-muted" :class="align === 'left' && 'md:shrink-0 md:text-right'">{{ subheading }}</p>
  </div>
</template>
