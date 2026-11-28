<script setup lang="ts">
/** Types and deletes each word in turn; static first word on the server and for reduced motion. */
const props = withDefaults(defineProps<{ words: string[]; speed?: number; pause?: number; enabled?: boolean }>(), {
  speed: 70,
  pause: 1600,
  enabled: true,
});

const text = ref(props.words[0] ?? '');
let timer: ReturnType<typeof setTimeout> | undefined;

onMounted(() => {
  if (!props.enabled || props.words.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let word = 0;
  let deleting = true;
  const tick = () => {
    const full = props.words[word] ?? '';
    if (deleting) {
      text.value = full.slice(0, text.value.length - 1);
      if (!text.value) {
        deleting = false;
        word = (word + 1) % props.words.length;
      }
      timer = setTimeout(tick, props.speed / 2);
    } else {
      const next = props.words[word] ?? '';
      text.value = next.slice(0, text.value.length + 1);
      if (text.value === next) {
        deleting = true;
        timer = setTimeout(tick, props.pause);
        return;
      }
      timer = setTimeout(tick, props.speed);
    }
  };
  timer = setTimeout(tick, props.pause + 600);
});
onBeforeUnmount(() => clearTimeout(timer));
</script>

<template>
  <span>
    <span>{{ text }}</span>
    <span v-if="enabled && words.length > 1" aria-hidden="true" class="ml-0.5 inline-block w-0.5 bg-primary align-middle" style="height: 1em; animation: caret 0.55s ease-in-out infinite alternate" />
  </span>
</template>
