<script setup lang="ts">
import type { Portal, PortalButton, PortalSection } from '~/types/api';

/** Hero (bento style): name, title, photo come from Profile; texts from Portal Content. */
const props = defineProps<{
  section: PortalSection<{ greeting?: string; description?: string; typingWords?: string[]; primaryButton?: PortalButton; secondaryButton?: PortalButton }>;
  portal: Portal;
}>();

const profile = computed(() => props.portal.profile);
const words = computed(() => (props.section.content.typingWords?.length ? props.section.content.typingWords : [profile.value.title]));
const animations = computed(() => props.portal.settings.animations?.enabled !== false && props.portal.activeFeatures.includes('portal_animations'));
const typing = computed(() => animations.value && props.portal.settings.animations?.typingEffect !== false);
const buttons = computed(() =>
  [
    props.section.content.primaryButton && { ...props.section.content.primaryButton, variant: 'primary' as const },
    props.section.content.secondaryButton && { ...props.section.content.secondaryButton, variant: 'secondary' as const },
  ].filter(Boolean) as (PortalButton & { variant: 'primary' | 'secondary' })[],
);
/**
 * Entrance: while the intro screen covers the hero, its entrance animations are held on their
 * first frame (paused); the intro bumps this counter on click, which releases them. No re-mount,
 * so nothing is rebuilt or re-decoded at the moment the animation starts.
 */
const replay = useState<number>('hero-replay', () => 0);
/** While the intro screen covers the hero, its particle network is paused (one canvas at a time). */
const introDone = useState<boolean>('intro-done', () => false);
const introCovering = computed(() => props.portal.activeFeatures.includes('portal_intro') && !introDone.value && replay.value === 0);
const hero = ref<HTMLElement | null>(null);
watch(replay, async () => {
  await nextTick();
  const rect = hero.value?.getBoundingClientRect();
  if (rect) window.dispatchEvent(new CustomEvent('particle-burst', { detail: { x: rect.width / 2, y: rect.top + rect.height / 2 } }));
});

/** Mouse depth: name/text, photo and badges move at different depths; the photo tilts. */
usePointerParallax(hero, () => animations.value);

/** First name on one line, the rest on the next, for the big two-line title. */
const nameLines = computed(() => {
  const [first, ...rest] = profile.value.fullName.trim().split(/\s+/);
  return rest.length ? [first, rest.join(' ')] : [first];
});
</script>

<template>
  <section id="home" ref="hero" class="relative flex min-h-[100svh] items-center overflow-hidden pt-28 pb-16" :class="introCovering && 'hero-hold'">
    <PortalParticleNetwork :settings="portal.settings.theme?.particles" :animate="animations" :paused="introCovering" fade-bottom />

    <!-- Light wave from the center (replays with the entrance) -->
    <div class="hero-wave pointer-events-none absolute top-1/2 left-1/2 size-40 rounded-full" aria-hidden="true" />

    <div class="scroll-hero-exit relative mx-auto grid w-full max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-[1.35fr_1fr]">
      <div class="parallax order-2 lg:order-1" style="--depth: -10">
        <span class="h-slide glass-solid inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-medium text-muted">
          <span class="size-2 animate-pulse rounded-full bg-primary" />
          {{ section.content.greeting }}
        </span>

        <h1 class="mt-6 text-6xl leading-[0.95] font-extrabold tracking-tighter text-text sm:text-7xl lg:text-8xl">
          <!-- each line slides up from behind a mask and comes into focus -->
          <span v-for="(line, i) in nameLines" :key="i" class="block overflow-hidden pb-[0.08em]">
            <span class="h-line block" :style="{ animationDelay: `${150 + i * 140}ms` }"><span :class="i === nameLines.length - 1 && 'hero-name'">{{ line }}</span></span>
          </span>
        </h1>

        <p class="h-wipe mt-6 min-h-[1.6em] font-mono text-lg text-primary sm:text-xl" style="animation-delay: 450ms">
          <span class="text-muted">&gt;_</span> <PortalTypingText :words="words" :enabled="typing" />
        </p>

        <p class="h-rise mt-5 max-w-xl text-base leading-relaxed text-muted sm:text-lg" style="animation-delay: 600ms">
          {{ section.content.description || profile.bio }}
        </p>

        <div class="mt-8 flex flex-wrap gap-3">
          <span v-for="(b, i) in buttons" :key="b.href" v-magnetic="0.25" class="inline-flex">
          <UiButton
            class="h-pop"
            :style="{ animationDelay: `${750 + i * 120}ms` }"
            :to="isExternal(b.href) ? undefined : b.href"
            :href="isExternal(b.href) ? b.href : undefined"
            :variant="b.variant"
            size="lg"
            :icon="b.icon"
            :icon-position="b.iconPosition"
          >
            {{ b.label }}
          </UiButton>
          </span>
        </div>
      </div>

      <!-- Photo tile with floating info badges -->
      <div class="order-1 flex justify-center lg:order-2 lg:justify-end">
        <div class="h-flip relative" style="animation-delay: 300ms">
          <div class="glow absolute -inset-24" style="--glow-strength: 35%" aria-hidden="true" />
          <div class="parallax" style="--depth: 16"><div class="tilt">
          <div class="glass-solid glass-highlight relative rotate-2 rounded-[2rem] p-2.5 transition duration-500 hover:rotate-0" :class="animations && 'animate-float'">
            <img
              v-if="profile.avatar"
              :src="profile.avatar.url"
              :alt="profile.fullName"
              width="400"
              height="480"
              fetchpriority="high"
              decoding="async"
              class="aspect-[5/6] w-64 rounded-[1.6rem] object-cover sm:w-72 lg:w-80"
            />
            <div v-else class="grid aspect-[5/6] w-64 place-items-center rounded-[1.6rem] bg-gradient-to-br from-primary/30 to-transparent sm:w-72 lg:w-80">
              <span class="text-8xl font-extrabold text-primary/80">{{ profile.fullName.slice(0, 1) }}</span>
            </div>
          </div>
          </div></div>

          <div v-if="profile.yearsExperience" class="parallax absolute -bottom-5 -left-6 z-10 sm:-left-10" style="--depth: 30"><div class="h-badge glass-solid rounded-2xl px-4 py-3 shadow-xl" style="animation-delay: 1000ms">
            <p class="text-2xl leading-none font-extrabold text-text">{{ profile.yearsExperience }}+</p>
            <p class="mt-1 text-xs text-muted">years of experience</p>
          </div></div>
          <div v-if="profile.availableForHire" class="parallax absolute -top-4 -right-3 z-10 sm:-right-6" style="--depth: 36"><div style="animation-delay: 1150ms" class="h-badge glass-solid flex items-center gap-2 rounded-full px-3.5 py-2 text-xs font-semibold text-success shadow-xl">
            <span class="size-2 animate-pulse rounded-full bg-success" /> Open for work
          </div></div>
        </div>
      </div>
    </div>

    <a href="#about" class="absolute bottom-6 left-1/2 hidden -translate-x-1/2 text-muted hover:text-text sm:block" aria-label="Scroll down">
      <Icon name="lucide:mouse" class="animate-bounce-soft size-6" />
    </a>
  </section>
</template>

<style scoped>
/* Last name line in the accent gradient (theme tokens only). */
/* ── Hero entrance (plays on load, or when the intro screen is clicked) ── */
.hero-hold :is(.h-line, .h-slide, .h-wipe, .h-rise, .h-pop, .h-flip, .h-badge, .hero-wave, .hero-name) {
  animation-play-state: paused;
}
.h-line { animation: h-line 0.9s cubic-bezier(0.22, 1, 0.36, 1) both; }
.h-slide { animation: h-slide 0.7s cubic-bezier(0.22, 1, 0.36, 1) both; }
.h-wipe { animation: h-wipe 0.9s cubic-bezier(0.65, 0, 0.35, 1) both; }
.h-rise { animation: h-rise 0.8s cubic-bezier(0.22, 1, 0.36, 1) both; }
.h-pop { animation: h-pop 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) both; }
.h-flip { animation: h-flip 1.1s cubic-bezier(0.22, 1, 0.36, 1) both; transform-style: preserve-3d; }
.h-badge { animation: h-pop 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) both; }
.hero-wave {
  translate: -50% -50%;
  background: radial-gradient(circle, color-mix(in srgb, var(--color-primary) 45%, transparent) 0%, transparent 70%);
  animation: h-wave 1.6s cubic-bezier(0.22, 1, 0.36, 1) both;
  will-change: transform, opacity;
}
@keyframes h-line {
  from { transform: translateY(105%) skewY(6deg); opacity: 0; }
  to { transform: none; opacity: 1; }
}
@keyframes h-slide { from { opacity: 0; transform: translateX(-24px); } to { opacity: 1; transform: none; } }
@keyframes h-wipe { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0 0 0 0); } }
@keyframes h-rise { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: none; } }
@keyframes h-pop { from { opacity: 0; transform: scale(0.6); } to { opacity: 1; transform: none; } }
@keyframes h-flip {
  from { opacity: 0; transform: perspective(900px) rotateY(-40deg) rotateZ(8deg) scale(0.8); }
  to { opacity: 1; transform: none; }
}
@keyframes h-wave { from { opacity: 0.9; transform: scale(0); } to { opacity: 0; transform: scale(9); } }

.hero-name {
  background: linear-gradient(90deg, var(--color-primary), color-mix(in srgb, var(--color-primary) 60%, var(--color-text)), var(--color-primary));
  background-size: 200% auto;
  background-clip: text;
  -webkit-background-clip: text;
  color: transparent;
  /* one sweep only: an endless background animation repaints the huge text every frame */
  animation: shimmer 2.4s ease-out 1 1.2s both;
}
</style>
