import type { $Fetch, FetchOptions } from 'ofetch';

export type ApiOptions = FetchOptions<'json'>;

const NO_REFRESH_URLS = ['/api/auth/login', '/api/auth/register', '/api/auth/refresh', '/api/auth/logout'];

export default defineNuxtPlugin((nuxtApp) => {
  const requestFetch = useRequestFetch() as $Fetch;
  let refreshing: Promise<void> | null = null;

  function refreshSession(): Promise<void> {
    refreshing ??= requestFetch<void>('/api/auth/refresh', { method: 'POST' }).finally(() => {
      refreshing = null;
    });
    return refreshing;
  }

  async function onSessionExpired(): Promise<void> {
    useAuthStore(nuxtApp.$pinia).reset();
    await nuxtApp.runWithContext(() => navigateTo('/login'));
  }

  function withSocketId(options?: ApiOptions): ApiOptions | undefined {
    const socketId = import.meta.client ? currentSocketId() : undefined;
    if (!socketId) {
      return options;
    }
    const headers = new Headers(options?.headers);
    headers.set(SOCKET_ID_HEADER, socketId);
    return { ...options, headers };
  }

  async function api<T>(url: string, rawOptions?: ApiOptions): Promise<T> {
    const options = withSocketId(rawOptions);
    try {
      return await requestFetch<T>(url, options);
    } catch (error) {
      if (import.meta.server || !isUnauthorized(error) || NO_REFRESH_URLS.includes(url)) {
        throw error;
      }

      try {
        await refreshSession();
      } catch {
        await onSessionExpired();
        throw error;
      }

      return requestFetch<T>(url, options);
    }
  }

  return { provide: { api } };
});
