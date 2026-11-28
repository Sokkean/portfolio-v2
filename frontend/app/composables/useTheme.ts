type Mode = 'dark' | 'light';

/**
 * Dark / Light mode (docs/features/theme.md). The choice lives in a cookie so the
 * server renders the right class (no flash). The admin panel uses its own cookie.
 */
export function useTheme(scope: 'portal' | 'admin' = 'portal') {
  const defaultMode = useState<Mode>('theme-default', () => 'dark');
  const cookie = useCookie<Mode | null>(scope === 'admin' ? 'admin-theme' : 'theme', {
    maxAge: 60 * 60 * 24 * 365,
    sameSite: 'lax',
  });
  const mode = computed<Mode>(() => cookie.value ?? defaultMode.value);
  const isDark = computed(() => mode.value === 'dark');

  /** Switches with a circle expanding from the clicked element (View Transitions API). */
  async function toggle(event?: MouseEvent) {
    const next: Mode = isDark.value ? 'light' : 'dark';
    const apply = () => {
      cookie.value = next;
      document.documentElement.classList.toggle('dark', next === 'dark');
    };
    const doc = document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void> } };
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!doc.startViewTransition || reduced) return apply();

    const x = event?.clientX ?? window.innerWidth - 40;
    const y = event?.clientY ?? 40;
    const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    const transition = doc.startViewTransition(apply);
    await transition.ready;
    document.documentElement.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
      { duration: 450, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', pseudoElement: '::view-transition-new(root)' },
    );
  }

  return { mode, isDark, toggle, defaultMode };
}
