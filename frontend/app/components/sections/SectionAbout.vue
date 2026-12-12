<script setup lang="ts">
import type { Portal, PortalSection } from '~/types/api';

/**
 * About, editorial layout (2 columns on desktop):
 *   [ portrait + name ] [ lead statement, body, stats row, details, CV + socials ]
 */
const props = defineProps<{
  section: PortalSection<{ label?: string; stats?: { value: string; label: string }[] }>;
  portal: Portal;
}>();
const profile = computed(() => props.portal.profile);
const canDownloadCv = computed(() => !!profile.value.cv && props.portal.activeFeatures.includes('cv_download'));
const stats = computed(() => (props.section.content.stats ?? []).slice(0, 3));
/** The first sentence of the bio is the big lead; the rest reads as normal body text. */
const bio = computed(() => {
  const text = profile.value.bio.trim();
  const m = text.match(/^(.+?[.!?])\s+(.+)$/s);
  return m ? { lead: m[1]!, rest: m[2]! } : { lead: text, rest: '' };
});
</script>

<template>
  <section id="about" class="mx-auto max-w-6xl px-4 py-24 sm:px-6">
    <PortalSectionHeading :label="section.content.label" :heading="section.heading" :subheading="section.subheading" />

    <div class="grid gap-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
      <!-- Portrait with an offset accent frame -->
      <figure v-reveal:left class="mx-auto w-full max-w-sm lg:max-w-none">
        <div class="group relative mr-4 mb-4">
          <span class="absolute inset-0 translate-x-4 translate-y-4 rounded-3xl border border-primary/50 transition-transform duration-500 group-hover:translate-x-2 group-hover:translate-y-2" aria-hidden="true" />
          <img
            v-if="profile.avatar"
            :src="profile.avatar.url"
            :alt="profile.fullName"
            width="480"
            height="600"
            loading="lazy"
            class="relative aspect-4/5 w-full rounded-3xl border border-border object-cover"
          />
          <span v-else class="relative grid aspect-4/5 w-full place-items-center rounded-3xl border border-border bg-surface text-8xl font-extrabold text-primary">
            {{ profile.fullName.slice(0, 1) }}
          </span>
        </div>
        <figcaption class="mt-6 border-t border-border pt-5">
          <p class="text-xl font-bold text-text">{{ profile.fullName }}</p>
          <p class="mt-1 font-mono text-xs tracking-wider text-primary uppercase">{{ profile.title }}</p>
        </figcaption>
      </figure>

      <div v-reveal:right class="flex flex-col">
        <!-- bio: first sentence as the statement, the rest as body text -->
        <p class="text-2xl leading-snug font-semibold text-pretty text-text sm:text-3xl">{{ bio.lead }}</p>
        <p v-if="bio.rest" class="mt-6 text-lg leading-relaxed text-pretty text-muted">{{ bio.rest }}</p>

        <!-- stats split by hairlines -->
        <dl v-if="stats.length" class="mt-10 grid grid-cols-3 divide-x divide-border border-y border-border">
          <div v-for="(stat, i) in stats" :key="i" class="flex flex-col-reverse justify-end gap-1 px-3 py-6 first:pl-0 sm:px-4">
            <dt class="text-xs text-muted sm:text-sm">{{ stat.label }}</dt>
            <dd class="text-4xl font-extrabold tracking-tight text-primary sm:text-5xl"><PortalCounter :value="stat.value" /></dd>
          </div>
        </dl>

        <!-- details -->
        <ul class="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm text-muted">
          <li class="inline-flex items-center gap-2">
            <span class="size-2 rounded-full" :class="profile.availableForHire ? 'animate-pulse bg-success' : 'bg-muted'" aria-hidden="true" />
            <span :class="profile.availableForHire && 'text-success'">{{ profile.availableForHire ? 'Available for work' : 'Not available now' }}</span>
          </li>
          <li v-if="profile.location" class="inline-flex items-center gap-2"><Icon name="lucide:map-pin" class="size-4 text-primary" />{{ profile.location }}</li>
          <li>
            <a :href="`mailto:${profile.email}`" class="inline-flex items-center gap-2 hover:text-primary"><Icon name="lucide:mail" class="size-4 text-primary" />{{ profile.email }}</a>
          </li>
        </ul>

        <!-- actions -->
        <div class="mt-10 flex flex-wrap items-center gap-x-6 gap-y-4 lg:mt-auto lg:pt-10">
          <UiButton v-if="canDownloadCv" href="/api/public/profile/cv" size="lg" icon="lucide:download">Download CV</UiButton>
          <UiButton v-else href="#contact" size="lg" icon="lucide:send">Let's talk</UiButton>
          <PortalSocialLinks :links="profile.socialLinks" />
        </div>
      </div>
    </div>
  </section>
</template>
