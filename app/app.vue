<script setup lang="ts">
/** Sets <html class="dark"> on the server from the cookie (no flash of the wrong theme). */
const route = useRoute();
const isAdmin = computed(() => route.path.startsWith('/admin'));
const portalTheme = useTheme('portal');
const adminTheme = useTheme('admin');
const isDark = computed(() => (isAdmin.value ? adminTheme.isDark.value : portalTheme.isDark.value));

useHead({
  htmlAttrs: { class: computed(() => (isDark.value ? 'dark' : '')) },
  meta: [{ name: 'theme-color', content: computed(() => (isDark.value ? '#0f172a' : '#f8fafc')) }],
});
</script>

<template>
  <NuxtLoadingIndicator color="var(--color-primary)" :height="2" />
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
  <UiToaster />
  <UiConfirm />
</template>
