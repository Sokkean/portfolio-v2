<script setup lang="ts">
const model = defineModel<boolean>({ default: false });
defineProps<{ label?: string; hint?: string }>();
</script>

<template>
  <label class="flex cursor-pointer items-start gap-3">
    <button
      type="button"
      role="switch"
      :aria-checked="model"
      class="relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition"
      :class="model ? 'bg-primary' : 'bg-border'"
      @click="model = !model"
    >
      <span class="absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition" :class="model && 'translate-x-5'" />
    </button>
    <span v-if="label || hint">
      <span class="block text-sm font-medium text-text">{{ label }}</span>
      <span v-if="hint" class="block text-xs text-muted">{{ hint }}</span>
    </span>
  </label>
</template>
