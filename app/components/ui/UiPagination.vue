<script setup lang="ts">
import type { PageMeta } from '~/types/api';

const page = defineModel<number>({ required: true });
defineProps<{ meta: PageMeta | null | undefined }>();
</script>

<template>
  <div v-if="meta && meta.totalPages > 1" class="flex items-center justify-between gap-3 text-sm text-muted">
    <span>Page {{ meta.page }} of {{ meta.totalPages }} · {{ meta.total }} items</span>
    <div class="flex gap-2">
      <UiButton size="sm" variant="secondary" icon="lucide:chevron-left" :disabled="page <= 1" @click="page--">Prev</UiButton>
      <UiButton
        size="sm"
        variant="secondary"
        icon="lucide:chevron-right"
        icon-position="right"
        :disabled="page >= meta.totalPages"
        @click="page++"
      >
        Next
      </UiButton>
    </div>
  </div>
</template>
