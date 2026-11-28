/**
 * Mouse-driven depth for a section (docs/features/portal/animations.md, "Hero interaction").
 * Sets `--mx` / `--my` (-1 … 1, relative to the element's center) on `target` while the
 * pointer moves over it; children use them through the `parallax` / `tilt` classes in main.css.
 * Off on touch devices and for reduced motion. One rAF-throttled listener per section.
 */
export function usePointerParallax(target: Ref<HTMLElement | null>, enabled: () => boolean = () => true) {
  onMounted(() => {
    const el = target.value;
    if (!el || !enabled()) return;
    if (!window.matchMedia('(hover: hover)').matches || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let frame = 0;
    let x = 0;
    let y = 0;
    const apply = () => {
      frame = 0;
      el.style.setProperty('--mx', x.toFixed(3));
      el.style.setProperty('--my', y.toFixed(3));
    };
    useEventListener(el, 'pointermove', (e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      y = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      frame ||= requestAnimationFrame(apply);
    });
    useEventListener(el, 'pointerleave', () => {
      x = 0;
      y = 0;
      frame ||= requestAnimationFrame(apply);
    });
    onBeforeUnmount(() => cancelAnimationFrame(frame));
  });
}
