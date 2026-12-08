<script setup lang="ts">
import type { BoardDetail } from '~/types/models';

const route = useRoute();
const boardId = route.params.id as string;
const { $api } = useNuxtApp();

const {
  data: board,
  status,
  error,
  refresh,
} = await useAsyncData(`board:${boardId}`, () => $api<BoardDetail>(`/api/boards/${boardId}`), { deep: true });

const store = provideBoard(board);

useBoardRealtime(boardId, {
  onEvent: (event) => store.handleBoardEvent(event),
  onResync: () => refresh(),
});
const toast = useToast();
const columnList = useTemplateRef<HTMLElement>('columnList');

useSortable(columnList, {
  draggable: '[data-column-id]',
  handle: '[data-column-handle]',
  idAttribute: 'data-column-id',
  disabled: () => !store.canEdit.value,
  onMove: async ({ id, toIndex }) => {
    try {
      await store.moveColumn(id, toIndex);
    } catch (error) {
      toast.add({ title: 'Could not move column', description: getErrorMessage(error), color: 'error' });
    }
  },
});

useHead(() => ({ title: board.value?.title ?? 'Board' }));
</script>

<template>
  <div class="flex h-[calc(100vh-3.5rem)] flex-col">
    <UContainer v-if="error" class="py-10">
      <UEmpty
        v-if="error.statusCode === 404"
        icon="i-lucide-search-x"
        title="Board not found"
        description="It may have been deleted, or it belongs to someone else."
        :actions="[{ label: 'Back to boards', to: '/boards' }]"
      />
      <UAlert
        v-else
        color="error"
        variant="subtle"
        title="Could not load the board"
        :description="getErrorMessage(error)"
        :actions="[{ label: 'Try again', onClick: () => refresh() }]"
      />
    </UContainer>

    <div v-else-if="status === 'pending' && !board" class="flex gap-4 p-6">
      <USkeleton v-for="n in 3" :key="n" class="h-64 w-72 shrink-0" />
    </div>

    <template v-else-if="board">
      <div class="flex items-center gap-3 px-6 py-4">
        <UButton to="/boards" icon="i-lucide-arrow-left" variant="ghost" color="neutral" size="sm" aria-label="Back" />
        <h1 class="text-xl font-bold">{{ board.title }}</h1>
        <UBadge v-if="!store.isOwner.value" color="neutral" variant="subtle">{{ ROLE_LABELS[board.role] }}</UBadge>
        <UButton
          :to="`/boards/${board.id}/members`"
          icon="i-lucide-users"
          variant="ghost"
          color="neutral"
          size="sm"
          class="ml-auto"
        >
          Members
        </UButton>
      </div>

      <div ref="columnList" class="flex flex-1 items-start gap-4 overflow-x-auto px-6 pb-6">
        <BoardColumn v-for="column in store.columns.value" :key="column.id" :column="column" />
        <BoardAddColumn v-if="store.canEdit.value" />
      </div>

      <BoardCardModal />
    </template>
  </div>
</template>
