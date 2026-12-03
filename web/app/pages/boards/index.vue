<script setup lang="ts">
import type { Board } from '~/types/models';

const { $api } = useNuxtApp();
const toast = useToast();

const {
  data: boards,
  status,
  error,
  refresh,
} = await useAsyncData('boards', () => $api<Board[]>('/api/boards'), { default: () => [] });

const formOpen = ref(false);
const editing = ref<Board>();
const deleteOpen = ref(false);
const deleting = ref<Board>();
const deleteLoading = ref(false);

function openCreate() {
  editing.value = undefined;
  formOpen.value = true;
}

function openRename(board: Board) {
  editing.value = board;
  formOpen.value = true;
}

function openDelete(board: Board) {
  deleting.value = board;
  deleteOpen.value = true;
}

async function onSaved(board: Board) {
  toast.add({ title: editing.value ? 'Board renamed' : `Board "${board.title}" created`, color: 'success' });
  await refresh();
}

async function confirmDelete() {
  if (!deleting.value) {
    return;
  }
  deleteLoading.value = true;

  try {
    await $api(`/api/boards/${deleting.value.id}`, { method: 'DELETE' });
    toast.add({ title: 'Board deleted', color: 'success' });
    deleteOpen.value = false;
    await refresh();
  } catch (e) {
    toast.add({ title: 'Could not delete board', description: getErrorMessage(e), color: 'error' });
  } finally {
    deleteLoading.value = false;
  }
}
</script>

<template>
  <UContainer class="py-10">
    <div class="mb-6 flex items-center justify-between">
      <h1 class="text-2xl font-bold">Your boards</h1>
      <UButton v-if="boards.length" icon="i-lucide-plus" @click="openCreate">New board</UButton>
    </div>

    <div v-if="status === 'pending' && !boards.length" class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <USkeleton v-for="n in 3" :key="n" class="h-24" />
    </div>

    <UAlert
      v-else-if="error"
      color="error"
      variant="subtle"
      title="Could not load boards"
      :description="getErrorMessage(error)"
      :actions="[{ label: 'Try again', onClick: () => refresh() }]"
    />

    <UEmpty
      v-else-if="!boards.length"
      icon="i-lucide-layout-dashboard"
      title="No boards yet"
      description="Create your first board to start organizing tasks."
      :actions="[{ label: 'Create board', icon: 'i-lucide-plus', onClick: openCreate }]"
    />

    <div v-else class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <BoardCard
        v-for="board in boards"
        :key="board.id"
        :board="board"
        @rename="openRename(board)"
        @delete="openDelete(board)"
      />
    </div>

    <BoardFormModal v-model:open="formOpen" :board="editing" @saved="onSaved" />
    <ConfirmModal
      v-model:open="deleteOpen"
      title="Delete board?"
      :description="`“${deleting?.title}” will be deleted permanently.`"
      confirm-label="Delete"
      :loading="deleteLoading"
      @confirm="confirmDelete"
    />
  </UContainer>
</template>
