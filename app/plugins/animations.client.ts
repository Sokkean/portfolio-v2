/**
 * Scroll reveal (docs/features/portal/animations.md):
 *   v-reveal                 fade up (default)
 *   v-reveal:left / :right   slide in from that side
 *   v-reveal:zoom            zoom in
 *   v-reveal:flip            3D flip up
 *   v-reveal="index"         stagger by 80 ms (works with any variant)
 * Children with `reveal-child` (style="--i: n") pop in one after another, and `reveal-word`
 * (inside a mask) rises word by word, once their parent is revealed.
 * Content is visible without JS; hiding is enabled only once this plugin runs.
 */
export default defineNuxtPlugin((nuxtApp) => {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /**
   * When every reveal transition of the element (and its children) has finished, drop the
   * reveal styles so the element's own hover transitions take over again without delay.
   */
  function cleanUp(el: HTMLElement) {
    requestAnimationFrame(() => {
      const running = el.getAnimations({ subtree: true }).filter((a) => a instanceof CSSTransition);
      Promise.race([Promise.allSettled(running.map((a) => a.finished)), new Promise((r) => setTimeout(r, 3000))]).then(() => {
        delete el.dataset.reveal;
        el.classList.remove('revealed');
        el.style.removeProperty('--reveal-delay');
      });
    });
  }

  const observer = reduced
    ? null
    : new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            const el = entry.target as HTMLElement;
            el.classList.add('revealed');
            observer?.unobserve(el);
            cleanUp(el);
          }
        },
        { threshold: 0.15, rootMargin: '0px 0px -40px 0px' },
      );

  nuxtApp.hook('app:mounted', () => {
    const html = document.documentElement;
    // Admin can turn animations or scroll reveal off (Features / Settings → Effects).
    if (!reduced && !html.classList.contains('no-anim') && !html.classList.contains('no-reveal')) html.classList.add('anim-ready');
  });

  nuxtApp.vueApp.directive<HTMLElement, number | undefined, string, string>('reveal', {
    mounted(el, binding) {
      el.dataset.reveal = binding.arg ?? '';
      if (binding.value) el.style.setProperty('--reveal-delay', `${Math.min(binding.value, 8) * 80}ms`);
      if (observer) observer.observe(el);
      else el.classList.add('revealed');
    },
    unmounted(el) {
      observer?.unobserve(el);
    },
  });
});
