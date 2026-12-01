<script setup lang="ts">
import type { HeroBackground, ThemeSettings } from '~/types/api';

/**
 * Hero / intro background in the style the admin picked (Settings → Theme → Hero background,
 * docs/features/theme.md). Canvas styles reuse PortalParticleNetwork; the CSS styles animate
 * only transform (no blur, no mask) and pause with the hero. Grid / dots get a soft spotlight
 * that follows the mouse through the hero's --mx / --my (usePointerParallax).
 */
const props = defineProps<{
  theme?: ThemeSettings;
  animate?: boolean;
  paused?: boolean;
  fadeBottom?: boolean;
}>();

const style = computed<HeroBackground>(() => props.theme?.background ?? 'particles');
const moving = computed(() => props.animate !== false);
</script>

<template>
  <PortalParticleNetwork
    v-if="style === 'particles' || style === 'stars'"
    :settings="theme?.particles"
    :animate="animate"
    :paused="paused"
    :fade-bottom="fadeBottom"
    :links="style === 'particles'"
  />

  <div
    v-else-if="style !== 'none'"
    aria-hidden="true"
    class="hero-bg pointer-events-none absolute inset-0 overflow-hidden"
    :class="[!moving && 'is-still', paused && 'is-paused']"
  >
    <!-- Aurora: large accent glows drifting slowly -->
    <template v-if="style === 'aurora'">
      <div class="glow aurora absolute -top-1/4 -left-1/4 size-[60rem]" style="--glow-strength: 34%; animation-duration: 18s" />
      <div class="glow aurora absolute top-1/4 -right-1/4 size-[54rem]" style="--glow: color-mix(in srgb, var(--color-primary) 50%, var(--color-success)); --glow-strength: 22%; animation-duration: 24s; animation-direction: reverse" />
      <div class="glow aurora absolute -bottom-1/3 left-1/4 size-[50rem]" style="--glow: color-mix(in srgb, var(--color-primary) 60%, var(--color-text)); --glow-strength: 20%; animation-duration: 30s" />
    </template>

    <!-- Soft gradient: still glows -->
    <template v-else-if="style === 'gradient'">
      <div class="glow absolute -top-1/3 left-1/2 size-[64rem] -translate-x-1/2" style="--glow-strength: 30%" />
      <div class="glow absolute -right-1/4 -bottom-1/2 size-[48rem]" style="--glow: color-mix(in srgb, var(--color-primary) 55%, var(--color-text)); --glow-strength: 16%" />
    </template>

    <!-- Grid lines / dot matrix: a slowly moving pattern, edges faded, mouse spotlight -->
    <template v-else>
      <div class="glow spotlight absolute top-1/2 left-1/2 size-[44rem]" style="--glow-strength: 26%" />
      <div class="pattern absolute -inset-16" :class="style === 'grid' ? 'pattern-grid' : 'pattern-dots'" />
      <div class="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_20%,var(--color-bg)_78%)]" />
    </template>
  </div>

  <div v-if="fadeBottom && style !== 'particles' && style !== 'stars'" aria-hidden="true" class="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-b from-transparent to-bg" />
</template>

<style scoped>
.aurora {
  animation: aurora ease-in-out infinite alternate;
  will-change: transform;
}
@keyframes aurora {
  0% { transform: translate3d(0, 0, 0) scale(1) rotate(0deg); }
  50% { transform: translate3d(8%, 6%, 0) scale(1.12) rotate(12deg); }
  100% { transform: translate3d(-6%, 10%, 0) scale(0.94) rotate(-8deg); }
}

.pattern {
  --cell: 56px;
  animation: pattern-pan 24s linear infinite;
  will-change: transform;
}
.pattern-grid {
  background-image:
    linear-gradient(to right, color-mix(in srgb, var(--color-primary) 16%, transparent) 1px, transparent 1px),
    linear-gradient(to bottom, color-mix(in srgb, var(--color-primary) 16%, transparent) 1px, transparent 1px);
  background-size: var(--cell) var(--cell);
}
.pattern-dots {
  --cell: 28px;
  background-image: radial-gradient(color-mix(in srgb, var(--color-primary) 55%, transparent) 1.3px, transparent 1.8px);
  background-size: var(--cell) var(--cell);
  animation-duration: 18s;
}
/* moves exactly one cell, so the loop is seamless */
@keyframes pattern-pan {
  from { transform: translate3d(0, 0, 0); }
  to { transform: translate3d(var(--cell), var(--cell), 0); }
}

.spotlight {
  transform: translate3d(calc(-50% + var(--mx, 0) * 28vw), calc(-50% + var(--my, 0) * 26vh), 0);
  transition: transform 0.6s cubic-bezier(0.22, 1, 0.36, 1);
}

.is-paused .aurora,
.is-paused .pattern {
  animation-play-state: paused;
}
.is-still .aurora,
.is-still .pattern {
  animation: none;
}
</style>
