<script setup lang="ts">
import type { AuthUser } from '~/types/api';

/** docs/features/auth.md: account, password, sessions. */
definePageMeta({ layout: 'admin' });

const auth = useAuthStore();
const api = useApi();
const toast = useToast();
const { confirm } = useConfirm();

const account = reactive({ name: auth.user?.name ?? '', email: auth.user?.email ?? '' });
const password = reactive({ currentPassword: '', newPassword: '', confirm: '' });
const busy = ref('');

async function run(key: string, fn: () => Promise<void>) {
  busy.value = key;
  try {
    await fn();
  } catch (error) {
    toast.error(apiErrorMessage(error));
  } finally {
    busy.value = '';
  }
}

const saveAccount = () =>
  run('account', async () => {
    auth.user = await api.patch<AuthUser>('/auth/account', account);
    toast.success('Account updated');
  });

const changePassword = () =>
  run('password', async () => {
    if (password.newPassword !== password.confirm) throw new Error('New passwords do not match');
    await api.patch('/auth/change-password', { currentPassword: password.currentPassword, newPassword: password.newPassword });
    Object.assign(password, { currentPassword: '', newPassword: '', confirm: '' });
    toast.success('Password changed. Other devices were signed out.');
  });

async function logoutAll() {
  if (!(await confirm({ title: 'Sign out everywhere?', message: 'All devices, including this one, will be signed out.', confirmLabel: 'Sign out all', danger: true }))) return;
  await run('all', async () => {
    await api.post('/auth/logout-all');
    auth.clear();
    await navigateTo('/admin/login');
  });
}
</script>

<template>
  <div class="space-y-6">
    <AdminPageHeader title="Account & security" />
    <div class="grid gap-6 lg:grid-cols-2">
      <AdminCard title="Account">
        <form class="space-y-4" @submit.prevent="saveAccount">
          <UiInput v-model="account.name" label="Name" required />
          <UiInput v-model="account.email" label="Login email" type="email" required />
          <UiButton type="submit" :loading="busy === 'account'">Save</UiButton>
        </form>
      </AdminCard>

      <AdminCard title="Password" description="Changing it signs out your other devices.">
        <form class="space-y-4" @submit.prevent="changePassword">
          <UiInput v-model="password.currentPassword" label="Current password" type="password" autocomplete="current-password" required />
          <UiInput v-model="password.newPassword" label="New password" type="password" autocomplete="new-password" hint="At least 8 characters" required />
          <UiInput v-model="password.confirm" label="Repeat new password" type="password" autocomplete="new-password" required />
          <UiButton type="submit" :loading="busy === 'password'">Change password</UiButton>
        </form>
      </AdminCard>

      <AdminCard title="Sessions">
        <p class="mb-4 text-sm text-muted">Lost a device? Sign out of every session.</p>
        <UiButton variant="danger" icon="lucide:log-out" :loading="busy === 'all'" @click="logoutAll">Sign out everywhere</UiButton>
      </AdminCard>
    </div>
  </div>
</template>
