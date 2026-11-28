<script setup lang="ts">
import type { Portal } from '~/types/api';

/**
 * Floating rounded glass navbar (reference design). Over the animated hero it uses
 * opaque glass (no live blur); real backdrop blur only over static sections.
 */
const props = defineProps<{ portal: Portal }>();

const route = useRoute();
const { y } = useWindowScroll();
const { height } = useWindowSize();
const menuOpen = ref(false);
const activeHash = ref('');

const overHero = computed(() => y.value < height.value * 0.75);
const brand = computed(() => props.portal.settings.general?.siteName ?? props.portal.profile.fullName);
const allowToggle = computed(() => props.portal.settings.theme?.allowToggle !== false);

/** Highlights the section in view on the home page. */
onMounted(() => {
  const ids = props.portal.navbar.map((n) => n.href.split('#')[1]).filter(Boolean) as string[];
  const observer = new IntersectionObserver(
    (entries) => {
      for (const e of entries) if (e.isIntersecting) activeHash.value = e.target.id;
    },
    { rootMargin: '-45% 0px -50% 0px' },
  );
  const observe = () => ids.forEach((id) => document.getElementById(id) && observer.observe(document.getElementById(id)!));
  observe();
  watch(() => route.path, () => nextTick(observe));
  onBeforeUnmount(() => observer.disconnect());
});

function isActive(href: string) {
  const [path, hash] = href.split('#');
  if (hash) return route.path === (path || '/') && y.value >= 200 && activeHash.value === hash;
  if (href === '/') return route.path === '/' && (!activeHash.value || y.value < 200);
  return route.path.startsWith(href);
}

watch(() => route.fullPath, () => (menuOpen.value = false));
watch(menuOpen, (open) => (document.body.style.overflow = open ? 'hidden' : ''));
onKeyStroke('Escape', () => (menuOpen.value = false));
</script>

<template>
  <header class="fixed inset-x-0 top-0 z-40 px-4 pt-4 sm:pt-5">
    <nav
      class="enter mx-auto flex h-16 max-w-6xl items-center justify-between rounded-2xl px-4 transition-all duration-300 sm:px-5"
      :class="overHero ? 'glass-solid' : 'glass shadow-xl'"
      aria-label="Main"
    >
      <NuxtLink to="/" class="text-lg font-bold tracking-tight text-text">{{ brand }}</NuxtLink>

      <ul class="hidden items-center gap-1 md:flex">
        <li v-for="item in portal.navbar" :key="item.id">
          <NuxtLink
            :to="item.href"
            :target="item.targetBlank ? '_blank' : undefined"
            class="group relative rounded-full px-3.5 py-2 text-[15px] font-medium transition"
            :class="isActive(item.href) ? 'text-text' : 'text-muted hover:text-text'"
          >
            {{ item.label }}
            <span
              class="absolute inset-x-3.5 -bottom-0.5 h-0.5 origin-center rounded-full bg-primary transition-transform duration-300"
              :class="isActive(item.href) ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'"
            />
          </NuxtLink>
        </li>
      </ul>

      <div class="flex items-center gap-1">
        <UiThemeToggle v-if="allowToggle" />
        <button
          class="grid size-10 place-items-center rounded-full text-text hover:bg-text/8 md:hidden"
          :aria-expanded="menuOpen"
          aria-label="Menu"
          @click="menuOpen = !menuOpen"
        >
          <Icon :name="menuOpen ? 'lucide:x' : 'lucide:menu'" class="size-5" />
        </button>
      </div>
    </nav>

    <!-- Mobile menu -->
    <Transition
      enter-active-class="transition duration-300"
      enter-from-class="opacity-0 -translate-y-2"
      leave-active-class="transition duration-200"
      leave-to-class="opacity-0 -translate-y-2"
    >
      <div v-if="menuOpen" class="glass-strong mx-auto mt-3 max-w-6xl rounded-2xl p-3 md:hidden">
        <NuxtLink
          v-for="(item, i) in portal.navbar"
          :key="item.id"
          :to="item.href"
          class="enter block rounded-xl px-4 py-3 text-base font-medium text-text hover:bg-text/5"
          :style="{ animationDelay: `${i * 50}ms` }"
        >
          {{ item.label }}
        </NuxtLink>
      </div>
    </Transition>
  </header>
</template>
