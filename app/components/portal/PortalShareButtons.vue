<script setup lang="ts">
/** Share the current page (docs/features/portal/seo-sharing.md). Shown only when the feature is on. */
const props = defineProps<{ title: string }>();

const isOn = useFeature();
const toast = useToast();
const url = computed(() => (import.meta.client ? window.location.href : `${useRuntimeConfig().public.siteUrl}${useRoute().path}`));
const enc = encodeURIComponent;

const links = computed(() => [
  { label: 'Facebook', icon: 'simple-icons:facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${enc(url.value)}` },
  { label: 'LinkedIn', icon: 'simple-icons:linkedin', href: `https://www.linkedin.com/sharing/share-offsite/?url=${enc(url.value)}` },
  { label: 'Telegram', icon: 'simple-icons:telegram', href: `https://t.me/share/url?url=${enc(url.value)}&text=${enc(props.title)}` },
  { label: 'X', icon: 'simple-icons:x', href: `https://x.com/intent/post?url=${enc(url.value)}&text=${enc(props.title)}` },
]);

async function copy() {
  await navigator.clipboard.writeText(url.value);
  toast.success('Link copied');
}
</script>

<template>
  <div v-if="isOn('portal_share_buttons')" class="flex flex-wrap items-center gap-2">
    <span class="mr-1 text-sm text-muted">Share</span>
    <a
      v-for="l in links"
      :key="l.label"
      :href="l.href"
      target="_blank"
      rel="noopener noreferrer"
      :aria-label="`Share on ${l.label}`"
      class="glass-solid grid size-10 place-items-center rounded-full text-muted transition hover:scale-110 hover:text-primary"
    >
      <Icon :name="l.icon" class="size-4" />
    </a>
    <button class="glass-solid grid size-10 place-items-center rounded-full text-muted transition hover:scale-110 hover:text-primary" aria-label="Copy link" @click="copy">
      <Icon name="lucide:link" class="size-4" />
    </button>
  </div>
</template>
