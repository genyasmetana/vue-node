import type { LoginInput, RegisterInput, User } from '~/types/models';

export const useAuthStore = defineStore('auth', () => {
  const { $api } = useNuxtApp();

  const user = ref<User | null>(null);
  const loaded = ref(false);
  const isLoggedIn = computed(() => user.value !== null);

  async function fetchMe(): Promise<void> {
    try {
      user.value = await $api<User>('/api/auth/me');
    } catch (error) {
      if (!isUnauthorized(error)) {
        throw error;
      }
      user.value = null;
    } finally {
      loaded.value = true;
    }
  }

  async function login(input: LoginInput): Promise<void> {
    user.value = await $api<User>('/api/auth/login', { method: 'POST', body: input });
    loaded.value = true;
  }

  async function register(input: RegisterInput): Promise<void> {
    user.value = await $api<User>('/api/auth/register', { method: 'POST', body: input });
    loaded.value = true;
  }

  async function logout(): Promise<void> {
    await $api('/api/auth/logout', { method: 'POST' });
    reset();
  }

  function reset(): void {
    user.value = null;
    loaded.value = true;
  }

  return { user, loaded, isLoggedIn, fetchMe, login, register, logout, reset };
});
