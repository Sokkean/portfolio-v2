<script setup lang="ts">
const open = defineModel<boolean>({ default: false });
withDefaults(defineProps<{ title?: string; size?: 'sm' | 'md' | 'lg' }>(), { size: 'md' });

onKeyStroke('Escape', () => (open.value = false));
watch(open, (v) => {
  if (import.meta.client) document.body.style.overflow = v ? 'hidden' : '';
});
onBeforeUnmount(() => {
  if (import.meta.client) document.body.style.overflow = '';
});
</script>

<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition duration-200"
      enter-from-class="opacity-0"
      leave-active-class="transition duration-150"
      leave-to-class="opacity-0"
    >
      <div v-if="open" class="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center" @click.self="open = false">
        <div
          role="dialog"
          aria-modal="true"
          class="glass-strong max-h-[90vh] w-full overflow-y-auto rounded-2xl p-6"
          :class="{ sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl' }[size]"
        >
          <div class="mb-5 flex items-center justify-between gap-4">
            <h2 class="text-lg font-semibold text-text">{{ title }}</h2>
            <button class="rounded-lg p-1.5 text-muted hover:bg-text/5 hover:text-text" aria-label="Close" @click="open = false">
              <Icon name="lucide:x" class="size-5" />
            </button>
          </div>
          <slot />
          <div v-if="$slots.footer" class="mt-6 flex justify-end gap-3">
            <slot name="footer" />
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
