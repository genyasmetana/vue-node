<script setup lang="ts">
import type { RegisterInput } from '~/types/models';

const auth = useAuthStore();

const fields = [
  { name: 'name', label: 'Name', autocomplete: 'name' },
  { name: 'email', label: 'Email', type: 'email', autocomplete: 'email' },
  { name: 'password', label: 'Password', type: 'password', autocomplete: 'new-password', help: 'At least 8 characters' },
];

async function submit(values: Record<string, string>) {
  await auth.register(values as unknown as RegisterInput);
  await navigateTo('/boards');
}
</script>

<template>
  <AuthForm title="Sign up" submit-label="Create account" :fields="fields" :submit="submit">
    <template #footer>
      <p class="text-sm text-muted">
        Already have an account?
        <ULink to="/login" class="text-primary">Log in</ULink>
      </p>
    </template>
  </AuthForm>
</template>
