<script setup lang="ts">
import type { Portal, PortalSection } from '~/types/api';

/**
 * About as a bento grid (4 columns on desktop):
 *   [ bio 2×2 ][ stat ][ stat ]
 *   [ bio     ][ stat ][ open ]
 *   [ socials 2×1 ][ CV 2×1 ]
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
const tile ='glass glass-highlight card-hover rounded-3xl p-6';
</script>

<template>
  <section id="about" class="mx-auto max-w-6xl px-4 py-24 sm:px-6">
    <PortalSectionHeading :label="section.content.label" :heading="section.heading" :subheading="section.subheading" />

    <div class="grid auto-rows-[minmax(150px,auto)] grid-cols-2 gap-4 lg:grid-cols-4">
      <!-- Bio -->
      <article v-reveal:zoom :class="[tile, 'col-span-2 flex flex-col gap-5 lg:row-span-2 lg:p-8']">
        <!-- who: small photo, name, title -->
        <div class="flex items-center gap-3">
          <img v-if="profile.avatar" :src="profile.avatar.url" :alt="profile.fullName" width="48" height="48" loading="lazy" class="size-12 rounded-2xl object-cover ring-2 ring-primary/30" />
          <span v-else class="grid size-12 place-items-center rounded-2xl bg-primary/15 text-lg font-bold text-primary">{{ profile.fullName.slice(0, 1) }}</span>
          <div class="min-w-0">
            <p class="font-bold text-text">{{ profile.fullName }}</p>
            <p class="truncate text-sm text-primary">{{ profile.title }}</p>
          </div>
        </div>

        <!-- bio: first sentence as the lead, the rest as body text -->
        <div class="space-y-3">
          <p class="text-lg leading-snug font-semibold text-pretty text-text sm:text-xl">{{ bio.lead }}</p>
          <p v-if="bio.rest" class="leading-relaxed text-pretty text-muted">{{ bio.rest }}</p>
        </div>

        <p class="mt-auto flex flex-wrap gap-x-5 gap-y-2 border-t border-border pt-4 text-sm text-muted">
          <span v-if="profile.location" class="inline-flex items-center gap-1.5"><Icon name="lucide:map-pin" class="size-4 text-primary" />{{ profile.location }}</span>
          <a :href="`mailto:${profile.email}`" class="inline-flex items-center gap-1.5 hover:text-primary"><Icon name="lucide:mail" class="size-4 text-primary" />{{ profile.email }}</a>
        </p>
      </article>

      <!-- Stats -->
      <article v-for="(stat, i) in stats" :key="i" v-reveal:zoom="i + 1" :class="[tile, 'flex flex-col justify-end']">
        <p class="text-5xl font-extrabold tracking-tight text-primary"><PortalCounter :value="stat.value" /></p>
        <p class="mt-2 text-sm text-muted">{{ stat.label }}</p>
      </article>

      <!-- Availability -->
      <article v-reveal:zoom="4" :class="[tile, 'flex flex-col justify-between']">
        <span class="grid size-11 place-items-center rounded-2xl" :class="profile.availableForHire ? 'bg-success/15 text-success' : 'bg-text/8 text-muted'">
          <Icon :name="profile.availableForHire ? 'lucide:circle-check' : 'lucide:circle-pause'" class="size-6" />
        </span>
        <div>
          <p class="font-semibold text-text">{{ profile.availableForHire ? 'Available for work' : 'Not available now' }}</p>
          <p class="text-sm text-muted">{{ profile.title }}</p>
        </div>
      </article>

      <!-- Socials -->
      <article v-reveal:zoom="5" :class="[tile, 'col-span-2 flex flex-col justify-between gap-4']">
        <p class="text-sm font-semibold tracking-wider text-muted uppercase">Find me online</p>
        <PortalSocialLinks :links="profile.socialLinks" />
      </article>

      <!-- CV download -->
      <a
        v-if="canDownloadCv"
        v-reveal:zoom="6"
        href="/api/public/profile/cv"
        :class="[tile, 'group col-span-2 flex items-center justify-between gap-4 bg-primary/10']"
      >
        <div>
          <p class="text-2xl font-extrabold text-text">Download CV</p>
          <p class="text-sm text-muted">{{ profile.cv?.originalName }}</p>
        </div>
        <span class="grid size-14 place-items-center rounded-2xl bg-primary text-on-primary transition group-hover:translate-y-1">
          <Icon name="lucide:download" class="size-6" />
        </span>
      </a>
      <article v-else v-reveal:zoom="6" :class="[tile, 'col-span-2 flex items-center gap-4']">
        <Icon name="lucide:send" class="size-8 text-primary" />
        <p class="text-text">Have a project in mind? <a href="#contact" class="text-primary hover:underline">Let's talk</a></p>
      </article>
    </div>
  </section>
</template>
