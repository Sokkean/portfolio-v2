<script setup lang="ts">
const { y } = useWindowScroll();
const visible = computed(() => y.value > 600);
</script>

<template>
  <Transition
    enter-active-class="transition duration-300"
    enter-from-class="opacity-0 scale-75"
    leave-active-class="transition duration-200"
    leave-to-class="opacity-0 scale-75"
  >
    <button
      v-if="visible"
      class="glass fixed right-5 bottom-5 z-30 grid size-12 place-items-center rounded-full text-text transition hover:-translate-y-1 hover:text-primary"
      aria-label="Back to top"
      @click="y = 0"
    >
      <Icon name="lucide:arrow-up" class="size-5" />
    </button>
  </Transition>
</template>
