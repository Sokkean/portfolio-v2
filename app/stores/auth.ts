import { defineStore } from 'pinia';
import type { AuthUser } from '~/types/api';

interface SignedIn {
  accessToken: string;
  expiresIn: number;
  user: AuthUser;
}

/**
 * Admin session (docs/features/auth.md). The access token lives only in memory;
 * the refresh token is an httpOnly cookie the browser sends to /api/auth/refresh.
 */
export const useAuthStore = defineStore('auth', () => {
  const user = ref<AuthUser | null>(null);
  const accessToken = ref<string | null>(null);
  let refreshing: Promise<boolean> | null = null;

  function setSession(session: SignedIn) {
    accessToken.value = session.accessToken;
    user.value = session.user;
  }

  function clear() {
    accessToken.value = null;
    user.value = null;
  }

  /** Gets a new access token from the refresh cookie. Concurrent callers share one request. */
  function refresh(): Promise<boolean> {
    refreshing ??= $fetch<{ data: SignedIn }>('/api/auth/refresh', { method: 'POST' })
      .then((res) => {
        setSession(res.data);
        return true;
      })
      .catch(() => {
        clear();
        return false;
      })
      .finally(() => {
        refreshing = null;
      });
    return refreshing;
  }

  async function logout() {
    await $fetch('/api/auth/logout', { method: 'POST' }).catch(() => undefined);
    clear();
    await navigateTo('/admin/login');
  }

  return { user, accessToken, isSignedIn: computed(() => !!user.value), setSession, clear, refresh, logout };
});
