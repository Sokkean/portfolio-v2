<script setup lang="ts">
import type { AuthUser } from '~/types/api';

/**
 * Sign-in with email + password (docs/features/auth.md).
 * Split screen: brand panel (name/photo from Profile, particle network) + the form.
 */
definePageMeta({ layout: 'auth' });
useHead({ title: 'Sign in' });

interface SignedIn { accessToken: string; expiresIn: number; user: AuthUser }

const auth = useAuthStore();
const route = useRoute();
const { data: portal } = usePortal();
const profile = computed(() => portal.value?.profile);
const year = new Date().getFullYear();

const loading = ref(false);
const error = ref('');
const showPassword = ref(false);
const capsLock = ref(false);
const form = reactive({ email: '', password: '' });

const areas = [
  { icon: 'lucide:user-round', label: 'Profile & CV' },
  { icon: 'lucide:folder-kanban', label: 'Projects' },
  { icon: 'lucide:inbox', label: 'Messages' },
  { icon: 'lucide:palette', label: 'Theme & content' },
];

function checkCaps(e: KeyboardEvent) {
  capsLock.value = e.getModifierState?.('CapsLock') ?? false;
}

async function submit() {
  error.value = '';
  loading.value = true;
  try {
    const { data } = await $fetch<{ data: SignedIn }>('/api/auth/login', { method: 'POST', body: form });
    auth.setSession(data);
    const next = typeof route.query.next === 'string' && route.query.next.startsWith('/admin') ? route.query.next : '/admin';
    await navigateTo(next);
  } catch (e) {
    error.value = apiErrorMessage(e);
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <div class="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
    <!-- Brand panel (desktop) -->
    <aside class="relative hidden flex-col justify-between overflow-hidden border-r border-border bg-surface p-12 lg:flex">
      <PortalParticleNetwork />
      <div class="glow pointer-events-none absolute -top-48 -left-48 size-[40rem]" style="--glow-strength: 28%" aria-hidden="true" />

      <div class="relative flex items-center gap-3">
        <img v-if="profile?.avatar" :src="profile.avatar.url" :alt="profile.fullName" class="size-11 rounded-2xl object-cover ring-2 ring-primary/30" />
        <span v-else class="grid size-11 place-items-center rounded-2xl bg-primary text-lg font-bold text-on-primary">{{ profile?.fullName?.slice(0, 1) ?? 'P' }}</span>
        <div>
          <p class="font-bold">{{ profile?.fullName ?? 'Portfolio' }}</p>
          <p class="text-sm text-muted">Portfolio admin</p>
        </div>
      </div>

      <div class="relative max-w-md">
        <h2 class="text-4xl leading-tight font-extrabold tracking-tight">
          Manage your portfolio,
          <span class="text-primary">all in one place.</span>
        </h2>
        <p class="mt-4 text-muted">Update your profile, projects and skills, read messages and change how your site looks.</p>
        <ul class="mt-8 grid grid-cols-2 gap-3">
          <li v-for="a in areas" :key="a.label" class="flex items-center gap-3 rounded-xl border border-border bg-bg/60 px-4 py-3 text-sm">
            <Icon :name="a.icon" class="size-5 text-primary" />{{ a.label }}
          </li>
        </ul>
      </div>

      <div class="relative flex items-center justify-between text-sm text-muted">
        <NuxtLink to="/" class="inline-flex items-center gap-2 transition hover:text-text">
          <Icon name="lucide:arrow-left" class="size-4" /> View site
        </NuxtLink>
        <span>© {{ year }}</span>
      </div>
    </aside>

    <!-- Form -->
    <main class="flex items-center justify-center px-6 py-12">
      <div class="enter w-full max-w-sm">
        <!-- brand on small screens -->
        <div class="mb-8 flex items-center gap-3 lg:hidden">
          <span class="grid size-10 place-items-center rounded-xl bg-primary font-bold text-on-primary">{{ profile?.fullName?.slice(0, 1) ?? 'P' }}</span>
          <p class="font-bold">{{ profile?.fullName ?? 'Portfolio' }} <span class="font-normal text-muted">· admin</span></p>
        </div>

        <div class="mb-8">
          <span class="mb-5 grid size-12 place-items-center rounded-2xl bg-primary/15 text-primary">
            <Icon name="lucide:lock-keyhole" class="size-6" />
          </span>
          <h1 class="text-3xl font-extrabold tracking-tight">Welcome back</h1>
          <p class="mt-2 text-muted">Sign in to your admin panel.</p>
        </div>

        <form class="space-y-5" @submit.prevent="submit">
          <div v-if="error" role="alert" class="flex items-start gap-2.5 rounded-lg border border-danger/30 bg-danger/10 px-3.5 py-3 text-sm text-danger">
            <Icon name="lucide:circle-alert" class="mt-0.5 size-4 shrink-0" />{{ error }}
          </div>

          <UiInput v-model="form.email" label="Email" type="email" icon="lucide:mail" placeholder="you@example.com" autocomplete="username" required />
          <UiInput
            v-model="form.password"
            label="Password"
            :type="showPassword ? 'text' : 'password'"
            icon="lucide:lock"
            placeholder="••••••••"
            autocomplete="current-password"
            required
            :hint="capsLock ? 'Caps Lock is on' : undefined"
            @keyup="checkCaps"
            @keydown="checkCaps"
          >
            <template #trailing>
              <button
                type="button"
                class="grid size-8 place-items-center rounded-md text-muted transition hover:bg-text/5 hover:text-text"
                :aria-label="showPassword ? 'Hide password' : 'Show password'"
                @click="showPassword = !showPassword"
              >
                <Icon :name="showPassword ? 'lucide:eye-off' : 'lucide:eye'" class="size-4" />
              </button>
            </template>
          </UiInput>

          <UiButton type="submit" size="lg" block :loading="loading" icon="lucide:log-in" icon-position="right">Sign in</UiButton>
        </form>

        <p class="mt-8 text-xs leading-relaxed text-muted">
          Forgot your password? Reset it on the server:
          <code class="rounded bg-surface px-1.5 py-0.5 font-mono text-text">pnpm cli reset-password &lt;new&gt;</code>
        </p>
        <NuxtLink to="/" class="mt-6 inline-flex items-center gap-2 text-sm text-muted transition hover:text-text lg:hidden">
          <Icon name="lucide:arrow-left" class="size-4" /> View site
        </NuxtLink>
      </div>
    </main>
  </div>
</template>
