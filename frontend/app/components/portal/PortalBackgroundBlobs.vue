<script setup lang="ts">
/**
 * Soft color blobs behind glass sections (not in the hero: docs/features/portal/glass-design.md).
 * Drawn with the `glow` gradient utility (no blur filter) in the theme's accent colors.
 * `fixed`: cover the whole viewport (inner pages); otherwise fill the positioned parent.
 */
defineProps<{ fixed?: boolean }>();
</script>

<template>
  <div aria-hidden="true" class="pointer-events-none -z-10 overflow-hidden" :class="fixed ? 'fixed inset-0' : 'absolute inset-0'">
    <div
      class="glow absolute top-[5%] -left-60 size-[48rem]"
      style="--glow-strength: calc(var(--blob-opacity) * 160%); will-change: transform; animation: blob 22s ease-in-out infinite"
    />
    <div
      class="glow absolute top-[40%] -right-60 size-[44rem]"
      style="--glow: color-mix(in srgb, var(--color-primary) 55%, var(--color-text)); --glow-strength: calc(var(--blob-opacity) * 120%); will-change: transform; animation: blob 26s ease-in-out infinite reverse"
    />
    <div
      class="glow absolute -bottom-40 left-1/4 size-[40rem]"
      style="--glow: var(--color-primary-hover); --glow-strength: calc(var(--blob-opacity) * 110%); will-change: transform; animation: blob 30s ease-in-out infinite"
    />
  </div>
</template>
