<script setup lang="ts">
import type { DropdownMenuItem } from '@nuxt/ui';
import type { Board } from '~/types/models';

defineProps<{ board: Board }>();
const emit = defineEmits<{ rename: []; delete: [] }>();

const actions: DropdownMenuItem[] = [
  { label: 'Rename', icon: 'i-lucide-pencil', onSelect: () => emit('rename') },
  { label: 'Delete', icon: 'i-lucide-trash-2', color: 'error', onSelect: () => emit('delete') },
];
</script>

<template>
  <UCard>
    <div class="flex items-start justify-between gap-2">
      <div class="min-w-0">
        <NuxtLink :to="`/boards/${board.id}`" class="block truncate font-semibold hover:underline">
          {{ board.title }}
        </NuxtLink>
        <p class="mt-1 flex items-center gap-2 text-sm text-muted">
          <UBadge v-if="board.role !== 'owner'" color="neutral" variant="subtle" size="sm">
            {{ ROLE_LABELS[board.role] }}
          </UBadge>
          Updated <NuxtTime :datetime="board.updatedAt" date-style="medium" time-style="short" />
        </p>
      </div>
      <UDropdownMenu v-if="board.role === 'owner'" :items="actions">
        <UButton icon="i-lucide-ellipsis" variant="ghost" color="neutral" size="sm" aria-label="Board actions" />
      </UDropdownMenu>
    </div>
  </UCard>
</template>
