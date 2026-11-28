<script setup lang="ts">
const query = defineModel<string>('query', { required: true });
const tag = defineModel<string>('tag', { required: true });
defineProps<{ tags: { slug: string; name: string; icon?: string | null; count: number }[]; placeholder?: string }>();
</script>

<template>
  <div v-reveal class="mb-10 space-y-4">
    <label class="glass flex items-center gap-3 rounded-xl px-4 py-3">
      <Icon name="lucide:search" class="size-5 text-muted" />
      <input v-model="query" type="search" :placeholder="placeholder ?? 'Search…'" class="w-full bg-transparent text-text outline-none placeholder:text-muted/70" />
    </label>
    <div class="flex flex-wrap gap-2">
      <button
        class="rounded-full border px-3 py-1.5 text-sm transition"
        :class="!tag ? 'border-primary bg-primary/15 text-primary' : 'border-border text-muted hover:text-text'"
        @click="tag = ''"
      >
        All
      </button>
      <button
        v-for="t in tags"
        :key="t.slug"
        class="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition"
        :class="tag === t.slug ? 'border-primary bg-primary/15 text-primary' : 'border-border text-muted hover:text-text'"
        @click="tag = tag === t.slug ? '' : t.slug"
      >
        <Icon v-if="t.icon" :name="t.icon" class="size-4" />{{ t.name }}
        <span class="text-xs opacity-60">{{ t.count }}</span>
      </button>
    </div>
  </div>
</template>
