<script setup lang="ts">
const { toasts, dismiss } = useToast();
const icons = { success: 'lucide:circle-check', error: 'lucide:circle-alert', info: 'lucide:info' } as const;
</script>

<template>
  <div class="pointer-events-none fixed top-4 right-4 z-[60] flex w-[min(92vw,380px)] flex-col gap-2" aria-live="polite">
    <TransitionGroup
      enter-active-class="transition duration-300"
      enter-from-class="translate-x-6 opacity-0"
      leave-active-class="transition duration-200"
      leave-to-class="translate-x-6 opacity-0"
    >
      <div
        v-for="t in toasts"
        :key="t.id"
        class="glass-strong pointer-events-auto flex items-start gap-3 rounded-xl p-3.5 text-sm text-text"
      >
        <Icon
          :name="icons[t.type]"
          class="mt-0.5 size-5 shrink-0"
          :class="{ success: 'text-success', error: 'text-danger', info: 'text-primary' }[t.type]"
        />
        <p class="flex-1 whitespace-pre-line">{{ t.message }}</p>
        <button class="text-muted hover:text-text" aria-label="Dismiss" @click="dismiss(t.id)">
          <Icon name="lucide:x" class="size-4" />
        </button>
      </div>
    </TransitionGroup>
  </div>
</template>
