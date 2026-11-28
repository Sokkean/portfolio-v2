<script setup lang="ts">
/**
 * Click / tap effect anywhere on the portal (docs/features/portal/animations.md): one global
 * layer, never blocks clicks. Every click draws an expanding ring with a burst of sparks
 * flying outward; "connect" also pulls the particle network's dots to the click.
 * Transform/opacity only, at most 5 bursts on screen.
 */
const props = withDefaults(defineProps<{ type?: string }>(), { type: 'ripple' });

const SPARKS = 8;
const bursts = ref<{ id: number; x: number; y: number; turn: number }[]>([]);
let id = 0;

onMounted(() => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || props.type === 'none') return;
  const touch = !window.matchMedia('(hover: hover)').matches;

  useEventListener(document, 'pointerdown', (e: PointerEvent) => {
    const target = e.target as HTMLElement | null;
    if (target?.closest('input, textarea, select, [contenteditable], .no-click-effect')) return;
    if (window.getSelection()?.toString()) return;

    if (props.type === 'connect') window.dispatchEvent(new CustomEvent('particle-burst', { detail: { x: e.clientX, y: e.clientY } }));
    // random turn so consecutive bursts don't look identical
    const burst = { id: ++id, x: e.clientX, y: e.clientY, turn: Math.random() * 45 };
    bursts.value = [...bursts.value.slice(-4), burst];
    setTimeout(() => (bursts.value = bursts.value.filter((b) => b.id !== burst.id)), 700);
  });

  if (touch) document.documentElement.style.setProperty('--click-size', '64px');
});
</script>

<template>
  <div aria-hidden="true" class="pointer-events-none fixed inset-0 z-[70] overflow-hidden">
    <div v-for="b in bursts" :key="b.id" class="absolute" :style="{ left: `${b.x}px`, top: `${b.y}px` }">
      <span class="click-ring absolute rounded-full border-2 border-primary/70 bg-primary/10" />
      <span class="click-core absolute size-3 rounded-full bg-primary" />
      <span
        v-for="n in SPARKS"
        :key="n"
        class="click-spark absolute rounded-full bg-primary"
        :style="{ '--a': `${(n * 360) / SPARKS + b.turn}deg`, '--d': `${n % 2 ? 46 : 34}px` }"
      />
    </div>
  </div>
</template>

<style scoped>
.click-ring {
  width: var(--click-size, 80px);
  height: var(--click-size, 80px);
  animation: ripple 0.6s cubic-bezier(0.22, 1, 0.36, 1) forwards;
}
.click-core {
  animation: click-core 0.45s ease-out forwards;
}
.click-spark {
  width: 5px;
  height: 5px;
  animation: click-spark 0.6s cubic-bezier(0.22, 1, 0.36, 1) forwards;
}
@keyframes click-core {
  from { transform: translate(-50%, -50%) scale(1.4); opacity: 0.9; }
  to { transform: translate(-50%, -50%) scale(0); opacity: 0; }
}
@keyframes click-spark {
  from { transform: translate(-50%, -50%) rotate(var(--a)) translateX(4px) scale(1); opacity: 1; }
  to { transform: translate(-50%, -50%) rotate(var(--a)) translateX(var(--d)) scale(0.2); opacity: 0; }
}
</style>
