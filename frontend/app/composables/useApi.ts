import type { NitroFetchOptions } from 'nitropack';
import type { Paginated } from '~/types/api';

type Options = NitroFetchOptions<string> & { method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' };

/** The message of an API error (`{ statusCode, message }`, message may be a list). */
export function apiErrorMessage(error: unknown): string {
  const data = (error as { data?: { message?: string | string[] } })?.data;
  const message = data?.message ?? (error as Error)?.message ?? 'Something went wrong';
  return Array.isArray(message) ? message.join('\n') : message;
}

/**
 * Admin API client: adds the Bearer token, refreshes it once on 401 and retries,
 * unwraps `{ data }`. List endpoints return `{ data, meta }` through `list()`.
 */
export function useApi() {
  const auth = useAuthStore();

  async function raw<T>(url: string, options: Options = {}, retried = false): Promise<T> {
    try {
      return await $fetch<T>(url, {
        baseURL: '/api',
        ...options,
        headers: { ...(options.headers as Record<string, string>), ...(auth.accessToken && { authorization: `Bearer ${auth.accessToken}` }) },
      } as NitroFetchOptions<string>) as T;
    } catch (error) {
      const status = (error as { statusCode?: number }).statusCode;
      if (status === 401 && !retried && (await auth.refresh())) return raw<T>(url, options, true);
      if (status === 401) {
        auth.clear();
        await navigateTo('/admin/login');
      }
      throw error;
    }
  }

  return {
    async request<T>(url: string, options: Options = {}): Promise<T> {
      const res = await raw<{ data: T } | undefined>(url, options);
      return res?.data as T;
    },
    list<T>(url: string, query?: Record<string, unknown>): Promise<Paginated<T>> {
      return raw<Paginated<T>>(url, { query });
    },
    get<T>(url: string, query?: Record<string, unknown>) {
      return this.request<T>(url, { query });
    },
    post<T>(url: string, body?: unknown) {
      return this.request<T>(url, { method: 'POST', body: body as Record<string, unknown> });
    },
    put<T>(url: string, body?: unknown) {
      return this.request<T>(url, { method: 'PUT', body: body as Record<string, unknown> });
    },
    patch<T>(url: string, body?: unknown) {
      return this.request<T>(url, { method: 'PATCH', body: body as Record<string, unknown> });
    },
    delete(url: string) {
      return this.request<void>(url, { method: 'DELETE' });
    },
  };
}
