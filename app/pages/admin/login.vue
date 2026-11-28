<script setup lang="ts">
import type { AuthUser } from '~/types/api';

/** Sign-in with email + password (docs/features/auth.md). */
definePageMeta({ layout: 'auth' });
useHead({ title: 'Sign in' });

interface SignedIn { accessToken: string; expiresIn: number; user: AuthUser }

const auth = useAuthStore();
const route = useRoute();
const loading = ref(false);
const error = ref('');
const form = reactive({ email: '', password: '' });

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
  <div class="glass-strong glass-highlight enter rounded-3xl p-8">
    <div class="mb-6 text-center">
      <div class="mx-auto mb-3 grid size-12 place-items-center rounded-2xl bg-primary/15 text-primary">
        <Icon name="lucide:lock-keyhole" class="size-6" />
      </div>
      <h1 class="text-xl font-bold text-text">Admin sign in</h1>
    </div>
    <form class="space-y-4" @submit.prevent="submit">
      <UiInput v-model="form.email" label="Email" type="email" autocomplete="username" required />
      <UiInput v-model="form.password" label="Password" type="password" autocomplete="current-password" required />
      <p v-if="error" class="text-sm text-danger">{{ error }}</p>
      <UiButton type="submit" block :loading="loading">Sign in</UiButton>
    </form>
  </div>
</template>
