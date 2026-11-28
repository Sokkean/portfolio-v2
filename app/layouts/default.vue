<script setup lang="ts">
import type { ThemeTokens } from '~/types/api';

/** Public portal: floating navbar, glass background, footer, click effect, back to top. */
const { data: portal, error } = await usePortal();
const { defaultMode } = useTheme();

watchEffect(() => {
  const mode = portal.value?.settings.theme?.defaultMode;
  if (mode === 'dark' || mode === 'light') defaultMode.value = mode;
});

const isOn = (key: string) => portal.value?.activeFeatures.includes(key) ?? false;
const animations = computed(() => isOn('portal_animations') && portal.value?.settings.animations?.enabled !== false);
const glass = computed(() => isOn('portal_glass') && portal.value?.settings.glass?.enabled !== false);
const clickEffect = computed(() =>
  isOn('portal_click_effect') && animations.value ? (portal.value?.settings.animations?.clickEffect?.type ?? 'ripple') : 'none',
);

/** Theme preset + primary color from Settings → Theme, as CSS variables (overrides main.css defaults). */
const themeCss = computed(() => {
  const tokens = portal.value?.settings.theme?.tokens;
  if (!tokens) return '';
  const vars = (t: ThemeTokens) =>
    `--color-bg:${t.bg};--color-surface:${t.surface};--color-border:${t.border};--color-text:${t.text};--color-muted:${t.muted};--color-primary:${t.primary};--color-primary-hover:${t.primaryHover};--color-on-primary:${t.onPrimary};`;
  return `:root{${vars(tokens.light)}}html.dark{${vars(tokens.dark)}}`;
});

useHead({
  htmlAttrs: {
    class: computed(() =>
      [!glass.value && 'no-glass', !animations.value && 'no-anim', portal.value?.settings.animations?.scrollReveal === false && 'no-reveal']
        .filter(Boolean)
        .join(' '),
    ),
  },
  style: [{ key: 'theme-tokens', innerHTML: themeCss }],
});

if (error.value) throw createError({ statusCode: 503, statusMessage: 'The site is temporarily unavailable', fatal: true });

/**
 * Intro screen: shown every time the home page is loaded (each refresh). Within one page load,
 * navigating back to Home from another page doesn't show it again.
 */
const route = useRoute();
const introDone = useState<boolean>('intro-done', () => false);
const showIntro = computed(() => route.path === '/' && isOn('portal_intro') && !introDone.value);
const finishIntro = () => (introDone.value = true);
// Arriving on another page first (e.g. a shared /projects link) counts as "entered".
if (route.path !== '/') introDone.value = true;
</script>

<template>
  <div v-if="portal" class="relative min-h-screen overflow-x-clip">
    <PortalIntro v-if="showIntro" :portal="portal" @done="finishIntro" />
    <PortalNavbar :portal="portal" />
    <main class="relative isolate">
      <slot />
    </main>
    <PortalFooter :portal="portal" />
    <PortalBackToTop v-if="isOn('portal_back_to_top')" />
    <ClientOnly><PortalClickEffect :type="clickEffect" /></ClientOnly>
  </div>
</template>
