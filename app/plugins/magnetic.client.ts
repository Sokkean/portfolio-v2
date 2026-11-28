/**
 * `v-magnetic` (or `v-magnetic="0.35"` for strength): the element is pulled slightly toward
 * the cursor while hovered and springs back on leave. Transform only; off on touch devices
 * and for reduced motion. Shared by any call-to-action that should feel interactive.
 */
export default defineNuxtPlugin((nuxtApp) => {
  const active = window.matchMedia('(hover: hover)').matches && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  nuxtApp.vueApp.directive<HTMLElement & { _magnetOff?: () => void }, number | undefined>('magnetic', {
    mounted(el, binding) {
      if (!active) return;
      const strength = binding.value ?? 0.3;
      let frame = 0;
      el.style.transition = 'transform 0.35s cubic-bezier(0.22, 1, 0.36, 1)';
      const move = (e: PointerEvent) => {
        const r = el.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) * strength;
        const dy = (e.clientY - (r.top + r.height / 2)) * strength;
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => (el.style.transform = `translate3d(${dx}px, ${dy}px, 0)`));
      };
      const leave = () => {
        cancelAnimationFrame(frame);
        el.style.transform = '';
      };
      el.addEventListener('pointermove', move);
      el.addEventListener('pointerleave', leave);
      el._magnetOff = () => {
        el.removeEventListener('pointermove', move);
        el.removeEventListener('pointerleave', leave);
      };
    },
    unmounted(el) {
      el._magnetOff?.();
    },
  });
});
