<script setup lang="ts">
const auth = useAuthStore();
const loggingOut = ref(false);

async function logout() {
  loggingOut.value = true;
  try {
    await auth.logout();
    await navigateTo('/login');
  } finally {
    loggingOut.value = false;
  }
}
</script>

<template>
  <div class="min-h-screen">
    <header class="border-b border-default">
      <UContainer class="flex h-14 items-center justify-between">
        <div class="flex items-center gap-6">
          <NuxtLink to="/boards" class="font-bold">Taskboard</NuxtLink>
          <ULink v-if="auth.user" to="/boards" class="text-sm">Boards</ULink>
        </div>
        <div v-if="auth.user" class="flex items-center gap-3">
          <span class="text-sm text-muted">{{ auth.user.name }}</span>
          <UButton size="sm" variant="ghost" icon="i-lucide-log-out" :loading="loggingOut" @click="logout">
            Log out
          </UButton>
        </div>
      </UContainer>
    </header>
    <main>
      <slot />
    </main>
  </div>
</template>
