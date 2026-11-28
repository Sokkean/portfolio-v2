<script setup lang="ts">
import type { Portal } from '~/types/api';

/**
 * Site footer (docs/features/portal/navigation-layout.md): a glass card with the name, footer text,
 * availability, email + CV actions, links and socials; a bottom bar; and a large faded name.
 * All text comes from Profile / Portal Content (single source of truth).
 */
const props = defineProps<{ portal: Portal }>();
const year = new Date().getFullYear();
const profile = computed(() => props.portal.profile);
</script>

<template>
  <footer class="relative mt-16 overflow-hidden px-4 sm:px-6">
    <div v-reveal class="glass-solid glass-highlight relative mx-auto max-w-6xl overflow-hidden rounded-[2rem] p-8 sm:p-10 lg:p-12">
      <div class="glow pointer-events-none absolute -top-40 -right-32 size-[28rem]" style="--glow-strength: 30%" aria-hidden="true" />

      <div class="relative grid gap-10 lg:grid-cols-[1.4fr_1fr]">
        <!-- Who + actions -->
        <div>
          <span
            v-if="profile.availableForHire"
            class="inline-flex items-center gap-2 rounded-full border border-success/30 bg-success/10 px-3 py-1 text-xs font-semibold text-success"
          >
            <span class="size-2 animate-pulse rounded-full bg-success" /> Open for work
          </span>
          <p class="mt-4 text-3xl font-extrabold tracking-tight text-text sm:text-4xl">{{ profile.fullName }}</p>
          <p class="mt-1 font-mono text-sm text-primary">{{ profile.title }}</p>
          <p v-if="portal.footer.text" class="mt-4 max-w-md text-muted">{{ portal.footer.text }}</p>

          <div class="mt-7 flex flex-wrap gap-3">
            <UiButton :href="`mailto:${profile.email}`" icon="lucide:mail">{{ profile.email }}</UiButton>
            <UiButton v-if="profile.cv" href="/api/public/profile/cv" variant="secondary" icon="lucide:download">Download CV</UiButton>
          </div>
        </div>

        <!-- Links + socials -->
        <div class="grid gap-8 sm:grid-cols-2">
          <nav aria-label="Footer">
            <p class="text-xs font-semibold tracking-[0.2em] text-muted uppercase">Navigate</p>
            <ul class="mt-4 grid grid-cols-2 gap-x-6 gap-y-2.5 sm:grid-cols-1">
              <li v-for="item in portal.navbar" :key="item.id">
                <NuxtLink :to="item.href" class="group inline-flex items-center gap-2 text-text transition hover:text-primary">
                  <span class="h-px w-3 bg-muted/50 transition-all duration-300 group-hover:w-6 group-hover:bg-primary" />
                  {{ item.label }}
                </NuxtLink>
              </li>
            </ul>
          </nav>
          <div>
            <p class="text-xs font-semibold tracking-[0.2em] text-muted uppercase">Connect</p>
            <div class="mt-4">
              <PortalSocialLinks :links="profile.socialLinks" size="sm" />
            </div>
            <p v-if="profile.location" class="mt-5 flex items-center gap-2 text-sm text-muted">
              <Icon name="lucide:map-pin" class="size-4 text-primary" /> {{ profile.location }}
            </p>
          </div>
        </div>
      </div>

      <div class="relative mt-10 border-t border-border pt-6 text-sm text-muted">
        © {{ year }} {{ profile.fullName }}. {{ portal.footer.copyright }}
      </div>
    </div>

    <!-- Large faded name -->
    <p class="footer-name pointer-events-none mx-auto max-w-6xl text-center text-[17vw] leading-[0.8] font-extrabold tracking-tighter whitespace-nowrap select-none lg:text-[12rem]" aria-hidden="true">
      {{ profile.fullName }}
    </p>
  </footer>
</template>

<style scoped>
.footer-name {
  margin-top: 1.5rem;
  margin-bottom: -0.12em;
  background: linear-gradient(to bottom, color-mix(in srgb, var(--color-text) 14%, transparent), transparent 85%);
  background-clip: text;
  -webkit-background-clip: text;
  color: transparent;
}
</style>
