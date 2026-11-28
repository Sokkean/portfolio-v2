<script setup lang="ts">
import type { Portal } from '~/types/api';
import {
  SectionAbout,
  SectionBlog,
  SectionContact,
  SectionEducation,
  SectionExperience,
  SectionHero,
  SectionProjects,
  SectionServices,
  SectionSkills,
  SectionTestimonials,
} from '#components';

/** Renders the admin-ordered home sections by key (docs/features/portal-content.md). */
defineProps<{ portal: Portal }>();

const components: Record<string, Component> = {
  hero: SectionHero,
  about: SectionAbout,
  skills: SectionSkills,
  services: SectionServices,
  projects: SectionProjects,
  experience: SectionExperience,
  education: SectionEducation,
  testimonials: SectionTestimonials,
  blog: SectionBlog,
  contact: SectionContact,
};
</script>

<template>
  <template v-for="section in portal.sections" :key="section.key">
    <component :is="components[section.key]" v-if="components[section.key]" :section="section" :portal="portal" />
  </template>
</template>
