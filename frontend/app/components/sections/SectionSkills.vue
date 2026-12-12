<script setup lang="ts">
import type { PortalSection, SkillCategory } from '~/types/api';

/** Skills as editorial rows: category (and count) on the left, the stack as icon + name on the right. */
defineProps<{ section: PortalSection<{ label?: string }> }>();
const { data: categories } = await usePublicData<SkillCategory[]>('skills', '/public/skills');
</script>

<template>
  <section id="skills" class="mx-auto max-w-6xl px-4 py-24 sm:px-6">
    <PortalSectionHeading :label="section.content.label" :heading="section.heading" :subheading="section.subheading" />
    <ol class="border-b border-border">
      <PortalListRow v-for="(category, ci) in categories ?? []" :key="category.id" :index="ci">
        <template #aside>
          <span class="block text-sm font-semibold tracking-normal text-text normal-case">{{ category.name }}</span>
          {{ String(category.skills.length).padStart(2, '0') }} {{ category.skills.length === 1 ? 'tool' : 'tools' }}
        </template>
        <ul class="flex flex-wrap gap-x-8 gap-y-4">
          <li
            v-for="(skill, si) in category.skills"
            :key="skill.id"
            class="reveal-child group/skill flex items-center gap-2.5 text-lg font-medium text-text transition-colors hover:text-primary"
            :style="{ '--i': si }"
            :title="`${skill.name} · ${skill.level}%`"
          >
            <Icon :name="skill.icon || 'lucide:code-xml'" class="size-6 transition-transform duration-300 group-hover/skill:-translate-y-0.5 group-hover/skill:scale-110" aria-hidden="true" />
            {{ skill.name }}
          </li>
        </ul>
      </PortalListRow>
    </ol>
  </section>
</template>
