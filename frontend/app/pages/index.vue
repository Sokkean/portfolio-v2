<script setup lang="ts">
const { data: portal } = await usePortal();
await usePageSeo('home');
</script>

<template>
  <div v-if="portal" class="relative">
    <SectionRenderer :portal="portal" />
    <!-- Color blobs for the glass sections start below the hero (hero keeps the clean particle look) -->
    <div class="pointer-events-none absolute inset-x-0 top-[100svh] bottom-0 -z-10">
      <PortalBackgroundBlobs />
    </div>
  </div>
</template>
