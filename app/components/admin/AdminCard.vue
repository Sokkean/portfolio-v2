<script setup lang="ts">
defineProps<{ title?: string; description?: string }>();
</script>

<template>
  <section class="rounded-2xl border border-border bg-surface p-5 sm:p-6">
    <header v-if="title || $slots.actions" class="mb-5 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 class="font-semibold text-text">{{ title }}</h2>
        <p v-if="description" class="text-sm text-muted">{{ description }}</p>
      </div>
      <div class="flex gap-2"><slot name="actions" /></div>
    </header>
    <slot />
  </section>
</template>
