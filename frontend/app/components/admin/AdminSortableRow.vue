<script setup lang="ts">
/** One row of an admin list: content slot + move up/down, edit, delete (shared by every CRUD page). */
defineProps<{ first?: boolean; last?: boolean; hidden?: boolean }>();
defineEmits<{ up: []; down: []; edit: []; remove: [] }>();
</script>

<template>
  <li class="flex items-center gap-3 py-3">
    <div class="min-w-0 flex-1"><slot /></div>
    <UiBadge v-if="hidden">Hidden</UiBadge>
    <slot name="badges" />
    <button class="p-1.5 text-muted hover:text-text disabled:opacity-30" :disabled="first" aria-label="Move up" @click="$emit('up')"><Icon name="lucide:arrow-up" class="size-4" /></button>
    <button class="p-1.5 text-muted hover:text-text disabled:opacity-30" :disabled="last" aria-label="Move down" @click="$emit('down')"><Icon name="lucide:arrow-down" class="size-4" /></button>
    <button class="p-1.5 text-muted hover:text-text" aria-label="Edit" @click="$emit('edit')"><Icon name="lucide:pencil" class="size-4" /></button>
    <button class="p-1.5 text-muted hover:text-danger" aria-label="Delete" @click="$emit('remove')"><Icon name="lucide:trash-2" class="size-4" /></button>
  </li>
</template>
