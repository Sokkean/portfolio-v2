<script setup lang="ts">
import type { Translatable } from '~/types/api';

/** docs/features/skills.md */
definePageMeta({ layout: 'admin' });

interface Skill { id: number; categoryId: number; name: string; level: number; icon: string | null; isVisible: boolean }
interface Category { id: number; name: Translatable; skills: Skill[] }

const categories = useCrud<Category, { name: Translatable }>('skill-categories', () => ({ name: { en: '' } }));
// Skills are listed inside categories, so a skill change reloads the categories.
const skills = useCrud<Skill, Omit<Skill, 'id'>>('skills', () => ({ categoryId: 0, name: '', level: 80, icon: '', isVisible: true }), {
  reload: categories.load,
});

onMounted(categories.load);
</script>

<template>
  <div class="space-y-6">
    <AdminPageHeader title="Skills" description="Grouped by category. Icons use Iconify names, e.g. logos:nestjs.">
      <UiButton icon="lucide:plus" @click="categories.openCreate()">Add category</UiButton>
    </AdminPageHeader>

    <div v-if="categories.loading.value && !categories.items.value.length" class="skeleton h-64 rounded-2xl" />
    <AdminCard v-for="(cat, ci) in categories.items.value" :key="cat.id" :title="cat.name.en">
      <template #actions>
        <UiButton size="sm" variant="ghost" icon="lucide:arrow-up" :disabled="ci === 0" @click="categories.move(categories.items.value, ci, -1)" />
        <UiButton size="sm" variant="ghost" icon="lucide:pencil" @click="categories.openEdit(cat, (c) => ({ name: { ...c.name } }))" />
        <UiButton size="sm" variant="ghost" icon="lucide:trash-2" @click="categories.remove(cat, cat.name.en)" />
        <UiButton size="sm" icon="lucide:plus" @click="skills.openCreate({ categoryId: cat.id })">Skill</UiButton>
      </template>
      <ul v-if="cat.skills.length" class="divide-y divide-border">
        <li v-for="(skill, si) in cat.skills" :key="skill.id" class="flex items-center gap-3 py-2.5">
          <Icon v-if="skill.icon" :name="skill.icon" class="size-5" />
          <span class="flex-1 text-sm font-medium text-text">{{ skill.name }}</span>
          <UiBadge v-if="!skill.isVisible">Hidden</UiBadge>
          <span class="w-12 text-right text-xs text-muted">{{ skill.level }}%</span>
          <button class="p-1.5 text-muted hover:text-text" aria-label="Move up" @click="skills.move(cat.skills, si, -1)"><Icon name="lucide:arrow-up" class="size-4" /></button>
          <button class="p-1.5 text-muted hover:text-text" aria-label="Move down" @click="skills.move(cat.skills, si, 1)"><Icon name="lucide:arrow-down" class="size-4" /></button>
          <button class="p-1.5 text-muted hover:text-text" aria-label="Edit" @click="skills.openEdit(skill, ({ id: _id, ...rest }) => ({ ...rest, icon: rest.icon ?? '' }))"><Icon name="lucide:pencil" class="size-4" /></button>
          <button class="p-1.5 text-muted hover:text-danger" aria-label="Delete" @click="skills.remove(skill, skill.name)"><Icon name="lucide:trash-2" class="size-4" /></button>
        </li>
      </ul>
      <p v-else class="text-sm text-muted">No skills in this category yet. An empty category is hidden on the site.</p>
    </AdminCard>

    <UiModal v-model="categories.formOpen.value" :title="categories.editingId.value ? 'Edit category' : 'Add category'" size="sm">
      <form class="space-y-4" @submit.prevent="categories.save()">
        <UiInput v-model="categories.form.value.name.en" label="Name" required />
        <UiButton type="submit" block :loading="categories.saving.value">Save</UiButton>
      </form>
    </UiModal>

    <UiModal v-model="skills.formOpen.value" :title="skills.editingId.value ? 'Edit skill' : 'Add skill'" size="sm">
      <form class="space-y-4" @submit.prevent="skills.save()">
        <UiInput
          v-model="skills.form.value.categoryId"
          label="Category"
          :options="categories.items.value.map((c) => ({ value: c.id, label: c.name.en }))"
        />
        <UiInput v-model="skills.form.value.name" label="Name" required />
        <UiInput v-model="skills.form.value.icon" label="Icon" placeholder="logos:nestjs" hint="Browse names at icones.js.org" />
        <UiField :label="`Level: ${skills.form.value.level}%`">
          <input v-model.number="skills.form.value.level" type="range" min="0" max="100" step="5" class="w-full accent-[var(--color-primary)]" />
        </UiField>
        <UiSwitch v-model="skills.form.value.isVisible" label="Visible on the site" />
        <UiButton type="submit" block :loading="skills.saving.value">Save</UiButton>
      </form>
    </UiModal>
  </div>
</template>
