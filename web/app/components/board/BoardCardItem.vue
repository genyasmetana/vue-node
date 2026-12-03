<script setup lang="ts">
import type { Card } from '~/types/models';

defineProps<{ card: Card }>();
const store = useBoard();
</script>

<template>
  <button
    type="button"
    class="w-full rounded-md border border-default bg-default p-3 text-left shadow-xs hover:border-accented"
    @click="store.openCard(card.id)"
  >
    <p class="text-sm font-medium">{{ card.title }}</p>
    <div v-if="card.dueAt || card.description" class="mt-2 flex items-center gap-2 text-xs text-muted">
      <UBadge
        v-if="card.dueAt"
        :color="isOverdue(card.dueAt) ? 'error' : 'neutral'"
        variant="subtle"
        size="sm"
        icon="i-lucide-clock"
      >
        <NuxtTime :datetime="card.dueAt" month="short" day="numeric" hour="2-digit" minute="2-digit" />
      </UBadge>
      <UIcon v-if="card.description" name="i-lucide-align-left" aria-label="Has description" />
    </div>
  </button>
</template>
