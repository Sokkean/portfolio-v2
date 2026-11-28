<script setup lang="ts">
import type { Portal, PortalSection } from '~/types/api';

const props = defineProps<{
  section: PortalSection<{ label?: string; availability?: string; successMessage?: string }>;
  portal: Portal;
}>();
const profile = computed(() => props.portal.profile);
const formActive = computed(() => props.portal.activeFeatures.includes('contact_form'));
</script>

<template>
  <section id="contact" class="mx-auto max-w-6xl px-4 py-24 sm:px-6">
    <PortalSectionHeading :label="section.content.label" :heading="section.heading" :subheading="section.subheading" />
    <div class="grid gap-6 lg:grid-cols-[1fr_1.5fr]">
      <div v-reveal:left class="glass glass-highlight space-y-6 rounded-2xl p-6 sm:p-8">
        <UiBadge v-if="section.content.availability" color="success">
          <span class="size-2 animate-pulse rounded-full bg-success" /> {{ section.content.availability }}
        </UiBadge>
        <ul class="space-y-4 text-sm">
          <li>
            <a :href="`mailto:${profile.email}`" class="group flex items-center gap-3 text-text">
              <span class="grid size-11 place-items-center rounded-xl bg-primary/15 text-primary transition group-hover:scale-110"><Icon name="lucide:mail" class="size-5" /></span>
              {{ profile.email }}
            </a>
          </li>
          <li v-if="profile.phone">
            <a :href="`tel:${profile.phone}`" class="group flex items-center gap-3 text-text">
              <span class="grid size-11 place-items-center rounded-xl bg-primary/15 text-primary transition group-hover:scale-110"><Icon name="lucide:phone" class="size-5" /></span>
              {{ profile.phone }}
            </a>
          </li>
          <li v-if="profile.location" class="flex items-center gap-3 text-text">
            <span class="grid size-11 place-items-center rounded-xl bg-primary/15 text-primary"><Icon name="lucide:map-pin" class="size-5" /></span>
            {{ profile.location }}
          </li>
        </ul>
        <PortalSocialLinks :links="profile.socialLinks" />
      </div>
      <div v-reveal:right="1">
        <PortalContactForm v-if="formActive" :success-message="section.content.successMessage" />
        <UiEmpty v-else icon="lucide:mail" title="Email me directly" :text="profile.email" />
      </div>
    </div>
  </section>
</template>
