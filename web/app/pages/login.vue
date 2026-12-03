<script setup lang="ts">
import type { LoginInput } from '~/types/models';

const auth = useAuthStore();
const route = useRoute();

const fields = [
  { name: 'email', label: 'Email', type: 'email', autocomplete: 'email' },
  { name: 'password', label: 'Password', type: 'password', autocomplete: 'current-password' },
];

async function submit(values: Record<string, string>) {
  await auth.login(values as unknown as LoginInput);
  await navigateTo(safeRedirect(route.query.redirect));
}
</script>

<template>
  <AuthForm title="Log in" submit-label="Log in" :fields="fields" :submit="submit">
    <template #footer>
      <p class="text-sm text-muted">
        No account?
        <ULink to="/register" class="text-primary">Sign up</ULink>
      </p>
    </template>
  </AuthForm>
</template>
