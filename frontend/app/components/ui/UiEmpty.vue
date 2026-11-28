<script setup lang="ts">
withDefaults(defineProps<{ icon?: string; title: string; text?: string }>(), { icon: 'lucide:inbox' });
</script>

<template>
  <div class="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border px-6 py-14 text-center">
    <Icon :name="icon" class="size-10 text-muted/60" />
    <p class="font-medium text-text">{{ title }}</p>
    <p v-if="text" class="max-w-sm text-sm text-muted">{{ text }}</p>
    <div v-if="$slots.default" class="mt-3"><slot /></div>
  </div>
</template>
