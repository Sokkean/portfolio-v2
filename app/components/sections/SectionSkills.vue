<script setup lang="ts">
import type { PortalSection, SkillCategory } from '~/types/api';

/** Skills as bento tiles: the first category is the big tile, the rest fill around it. */
defineProps<{ section: PortalSection<{ label?: string }> }>();
const { data: categories } = await usePublicData<SkillCategory[]>('skills', '/public/skills');

/** Tile sizes by position (desktop, 4 columns). */
const spans = ['lg:col-span-2 lg:row-span-2', 'lg:col-span-2', 'lg:col-span-1', 'lg:col-span-1', 'lg:col-span-2', 'lg:col-span-2'];
</script>

<template>
  <section id="skills" class="mx-auto max-w-6xl px-4 py-24 sm:px-6">
    <PortalSectionHeading :label="section.content.label" :heading="section.heading" :subheading="section.subheading" />
    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <article
        v-for="(category, ci) in categories ?? []"
        :key="category.id"
        v-reveal:flip="ci"
        class="glass glass-highlight flex flex-col gap-5 rounded-3xl p-6 transition duration-300 hover:border-primary/40"
        :class="spans[ci % spans.length]"
      >
        <div class="flex items-center justify-between">
          <h3 class="text-lg font-bold text-text">{{ category.name }}</h3>
          <span class="font-mono text-xs text-muted">{{ String(category.skills.length).padStart(2, '0') }}</span>
        </div>
        <ul class="flex flex-wrap gap-2" :class="ci === 0 && 'gap-3'">
          <li
            v-for="(skill, si) in category.skills"
            :key="skill.id"
            class="reveal-child group relative overflow-hidden rounded-2xl border border-border bg-surface/50 transition hover:-translate-y-0.5 hover:border-primary/50"
            :style="{ '--i': si }"
            :class="ci === 0 ? 'px-4 py-3' : 'px-3 py-2'"
            :title="`${skill.name} · ${skill.level}%`"
          >
            <!-- level shown as a soft fill behind the chip -->
            <span class="skill-bar absolute inset-y-0 left-0 bg-primary/10" :style="{ '--level': `${skill.level}%` }" aria-hidden="true" />
            <span class="relative flex items-center gap-2 font-medium text-text" :class="ci === 0 ? 'text-base' : 'text-sm'">
              <Icon v-if="skill.icon" :name="skill.icon" :class="ci === 0 ? 'size-6' : 'size-4'" class="transition group-hover:scale-110" />
              {{ skill.name }}
            </span>
          </li>
        </ul>
      </article>
    </div>
  </section>
</template>
