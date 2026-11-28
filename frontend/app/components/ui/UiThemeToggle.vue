<script setup lang="ts">
const props = withDefaults(defineProps<{ scope?: 'portal' | 'admin' }>(), { scope: 'portal' });
const { isDark, toggle } = useTheme(props.scope);
</script>

<template>
  <button
    type="button"
    class="grid size-10 place-items-center rounded-full text-text transition hover:bg-text/8"
    :aria-label="isDark ? 'Switch to light mode' : 'Switch to dark mode'"
    @click="toggle($event)"
  >
    <Transition
      mode="out-in"
      enter-active-class="transition duration-300"
      enter-from-class="rotate-90 scale-50 opacity-0"
      leave-active-class="transition duration-200"
      leave-to-class="-rotate-90 scale-50 opacity-0"
    >
      <Icon v-if="isDark" key="sun" name="lucide:sun" class="size-5" />
      <Icon v-else key="moon" name="lucide:moon" class="size-5" />
    </Transition>
  </button>
</template>
