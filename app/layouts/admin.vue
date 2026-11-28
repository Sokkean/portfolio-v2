<script setup lang="ts">
/** Admin panel shell: sidebar + topbar. No glass, no particles (readability). */
const auth = useAuthStore();
const api = useApi();
const route = useRoute();
const sidebarOpen = ref(false);
const unread = ref(0);

const nav = [
  { to: '/admin', label: 'Dashboard', icon: 'lucide:layout-dashboard', exact: true },
  { to: '/admin/messages', label: 'Messages', icon: 'lucide:inbox', badge: true },
  { group: 'Content' },
  { to: '/admin/profile', label: 'Profile & CV', icon: 'lucide:user-round' },
  { to: '/admin/projects', label: 'Projects', icon: 'lucide:folder-kanban' },
  { to: '/admin/skills', label: 'Skills', icon: 'lucide:sparkles' },
  { to: '/admin/experiences', label: 'Experience', icon: 'lucide:briefcase' },
  { to: '/admin/educations', label: 'Education', icon: 'lucide:graduation-cap' },
  { to: '/admin/services', label: 'Services', icon: 'lucide:server' },
  { to: '/admin/testimonials', label: 'Testimonials', icon: 'lucide:message-square-quote' },
  { to: '/admin/posts', label: 'Blog', icon: 'lucide:notebook-pen' },
  { to: '/admin/media', label: 'Media library', icon: 'lucide:images' },
  { group: 'Site' },
  { to: '/admin/portal', label: 'Portal content', icon: 'lucide:layout-template' },
  { to: '/admin/features', label: 'Features', icon: 'lucide:toggle-right' },
  { to: '/admin/settings', label: 'Settings', icon: 'lucide:palette' },
  { to: '/admin/account', label: 'Account', icon: 'lucide:shield-check' },
] as const;

type NavLink = { to: string; label: string; icon: string; exact?: boolean; badge?: boolean };

const isActive = (item: NavLink) => (item.exact ? route.path === item.to : route.path.startsWith(item.to));

async function loadUnread() {
  unread.value = (await api.get<{ count: number }>('/admin/messages/unread-count').catch(() => ({ count: 0 }))).count;
}
onMounted(loadUnread);

// Error boundary: log the error, and clear it when the admin goes to another page.
let clearPageError: (() => void) | null = null;
const registerClear = (fn: () => void) => void (clearPageError = fn);
const pageError = (error: unknown) => console.error('[admin page error]', error);
watch(() => route.path, () => {
  clearPageError?.();
  clearPageError = null;
});
watch(() => route.fullPath, () => {
  sidebarOpen.value = false;
  loadUnread();
});
useHead({ title: 'Admin', meta: [{ name: 'robots', content: 'noindex, nofollow' }] });
</script>

<template>
  <div class="min-h-screen bg-bg">
    <!-- Sidebar -->
    <aside
      class="fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-border bg-surface transition-transform lg:translate-x-0"
      :class="sidebarOpen ? 'translate-x-0' : '-translate-x-full'"
    >
      <div class="flex h-16 items-center gap-2 border-b border-border px-5">
        <img src="/favicon.svg" alt="" class="size-7" />
        <span class="font-bold text-text">Portfolio Admin</span>
      </div>
      <nav class="flex-1 space-y-1 overflow-y-auto p-3">
        <template v-for="item in nav" :key="'group' in item ? item.group : item.to">
        <p v-if="'group' in item" class="px-3 pt-4 pb-1 text-[11px] font-semibold tracking-wider text-muted/70 uppercase">{{ item.group }}</p>
        <NuxtLink
          v-else
          :to="item.to"
          class="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition"
          :class="isActive(item) ? 'bg-primary/12 text-primary' : 'text-muted hover:bg-text/5 hover:text-text'"
        >
          <Icon :name="item.icon" class="size-[18px]" />
          <span class="flex-1">{{ item.label }}</span>
          <UiBadge v-if="'badge' in item && unread" color="primary">{{ unread }}</UiBadge>
        </NuxtLink>
        </template>
      </nav>
      <div class="border-t border-border p-3">
        <NuxtLink to="/" target="_blank" class="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-muted hover:bg-text/5 hover:text-text">
          <Icon name="lucide:external-link" class="size-[18px]" /> View site
        </NuxtLink>
      </div>
    </aside>
    <div v-if="sidebarOpen" class="fixed inset-0 z-30 bg-black/40 lg:hidden" @click="sidebarOpen = false" />

    <!-- Main -->
    <div class="lg:pl-64">
      <header class="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-border bg-bg/85 px-4 backdrop-blur sm:px-6">
        <button class="rounded-lg p-2 text-text hover:bg-text/5 lg:hidden" aria-label="Menu" @click="sidebarOpen = true">
          <Icon name="lucide:menu" class="size-5" />
        </button>
        <div class="flex-1" />
        <UiThemeToggle scope="admin" />
        <div class="hidden text-right text-sm sm:block">
          <p class="font-medium text-text">{{ auth.user?.name }}</p>
          <p class="text-xs text-muted">{{ auth.user?.email }}</p>
        </div>
        <UiButton variant="ghost" size="sm" icon="lucide:log-out" @click="auth.logout()">Logout</UiButton>
      </header>
      <main class="w-full p-4 sm:p-6 lg:p-8">
        <!-- A crash inside one page shows a message here instead of freezing navigation. -->
        <NuxtErrorBoundary @error="pageError">
          <slot />
          <template #error="{ error, clearError }">
            <UiEmpty icon="lucide:triangle-alert" title="This page hit an error" :text="String(error?.message ?? error)">
              <UiButton size="sm" variant="secondary" icon="lucide:rotate-cw" @click="clearError()">Try again</UiButton>
            </UiEmpty>
            <span class="hidden">{{ registerClear(clearError) }}</span>
          </template>
        </NuxtErrorBoundary>
      </main>
    </div>
  </div>
</template>
