/**
 * Protects /admin/** (docs/features/auth.md). The admin is client-only, so on first
 * load the session is restored from the refresh cookie.
 */
export default defineNuxtRouteMiddleware(async (to) => {
  if (!to.path.startsWith('/admin') || import.meta.server) return;
  const auth = useAuthStore();
  const isLogin = to.path === '/admin/login';

  if (!auth.isSignedIn) await auth.refresh();
  if (isLogin && auth.isSignedIn) return navigateTo('/admin');
  if (!isLogin && !auth.isSignedIn) return navigateTo({ path: '/admin/login', query: to.fullPath !== '/admin' ? { next: to.fullPath } : {} });
});
