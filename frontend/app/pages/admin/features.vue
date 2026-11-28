<script setup lang="ts">
/**
 * Switch whole features on/off for the live portfolio (docs/features/feature-toggles.md).
 * Switching off hides it from visitors; your data is kept.
 */
definePageMeta({ layout: 'admin' });

interface Feature {
  key: string;
  group: 'content' | 'portal';
  name: string;
  isActive: boolean;
  isCore: boolean;
  hides: string;
  comingSoon: boolean;
}

const api = useApi();
const toast = useToast();
const { confirm } = useConfirm();
const features = ref<Feature[]>([]);
const busy = ref('');

const groups = computed(() => [
  { title: 'Sections & pages', description: 'What visitors can see on your portfolio.', items: features.value.filter((f) => f.group === 'content') },
  { title: 'Effects', description: 'Visual extras on the portfolio.', items: features.value.filter((f) => f.group === 'portal') },
]);

onMounted(async () => {
  try {
    features.value = await api.get<Feature[]>('/admin/features');
  } catch (error) {
    toast.error(apiErrorMessage(error));
  }
});

async function toggle(feature: Feature, isActive: boolean) {
  if (!isActive && !(await confirm({ title: `Hide ${feature.name}?`, message: `Visitors won't see: ${feature.hides}. Your content is kept.`, confirmLabel: 'Hide' }))) {
    return;
  }
  busy.value = feature.key;
  try {
    const updated = await api.patch<Feature>(`/admin/features/${feature.key}`, { isActive });
    features.value = features.value.map((f) => (f.key === updated.key ? updated : f));
    toast.success(`${feature.name} ${isActive ? 'shown' : 'hidden'}`);
  } catch (error) {
    toast.error(apiErrorMessage(error));
  } finally {
    busy.value = '';
  }
}
</script>

<template>
  <div class="space-y-6">
    <AdminPageHeader title="Features" description="Keep your portfolio focused: switch features on when you have content for them. Nothing is deleted when off.">
      <UiButton variant="secondary" icon="lucide:external-link" href="/" external>View site</UiButton>
    </AdminPageHeader>

    <div v-if="!features.length" class="skeleton h-64 rounded-2xl" />
    <AdminCard v-for="group in groups" v-show="features.length" :key="group.title" :title="group.title" :description="group.description">
      <ul class="divide-y divide-border">
        <li v-for="f in group.items" :key="f.key" class="flex items-center gap-4 py-3.5">
          <div class="min-w-0 flex-1">
            <p class="flex items-center gap-2 text-sm font-medium text-text">
              {{ f.name }}
              <UiBadge v-if="f.comingSoon">Coming soon</UiBadge>
              <UiBadge v-else-if="f.isActive" color="success">On</UiBadge>
              <UiBadge v-else>Off</UiBadge>
            </p>
            <p class="text-xs text-muted">{{ f.hides }}</p>
          </div>
          <Icon v-if="busy === f.key" name="lucide:loader-circle" class="size-5 animate-spin text-muted" />
          <div :class="(f.comingSoon || f.isCore) && 'pointer-events-none opacity-40'">
            <UiSwitch :model-value="f.isActive" @update:model-value="toggle(f, $event)" />
          </div>
        </li>
      </ul>
    </AdminCard>
  </div>
</template>
