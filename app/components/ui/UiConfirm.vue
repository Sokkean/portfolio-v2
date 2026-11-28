<script setup lang="ts">
const { state, answer } = useConfirm();
const open = computed({ get: () => state.value.open, set: (v) => !v && answer(false) });
</script>

<template>
  <UiModal v-model="open" :title="state.title" size="sm">
    <p v-if="state.message" class="text-sm text-muted">{{ state.message }}</p>
    <template #footer>
      <UiButton variant="ghost" @click="answer(false)">Cancel</UiButton>
      <UiButton :variant="state.danger ? 'danger' : 'primary'" @click="answer(true)">{{ state.confirmLabel }}</UiButton>
    </template>
  </UiModal>
</template>
