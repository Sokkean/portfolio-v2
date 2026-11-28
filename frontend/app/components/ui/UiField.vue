<script setup lang="ts">
/** Label + control + hint/error wrapper used by every form input. */
defineProps<{ label?: string; hint?: string; error?: string; required?: boolean; for?: string }>();
</script>

<template>
  <div class="space-y-1.5">
    <label v-if="label" :for="$props.for" class="block text-sm font-medium text-text">
      {{ label }}<span v-if="required" class="text-danger"> *</span>
    </label>
    <slot />
    <p v-if="error" class="text-xs text-danger">{{ error }}</p>
    <p v-else-if="hint" class="text-xs text-muted">{{ hint }}</p>
  </div>
</template>
