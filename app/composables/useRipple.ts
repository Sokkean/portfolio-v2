/** Press ripple inside buttons and cards (one implementation, reused everywhere). */
export function useRipple() {
  const ripples = ref<{ id: number; x: number; y: number; size: number }[]>([]);
  let id = 0;

  function onPointerDown(event: PointerEvent) {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const el = event.currentTarget as HTMLElement;
    const rect = el.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height) * 2;
    const ripple = { id: ++id, x: event.clientX - rect.left, y: event.clientY - rect.top, size };
    ripples.value = [...ripples.value.slice(-2), ripple];
    setTimeout(() => (ripples.value = ripples.value.filter((r) => r.id !== ripple.id)), 650);
  }

  return { ripples, onPointerDown };
}
