<script setup lang="ts">
import type { DropdownMenuItem } from '@nuxt/ui';
import type { ColumnWithCards } from '~/types/models';

const props = defineProps<{ column: ColumnWithCards }>();
const store = useBoard();
const toast = useToast();

const renaming = ref(false);
const newTitle = ref('');
const deleteOpen = ref(false);
const deleting = ref(false);
const addingCard = ref(false);
const cardTitle = ref('');
const savingCard = ref(false);
const cardList = useTemplateRef<HTMLElement>('cardList');

useSortable(cardList, {
  group: 'cards',
  draggable: '[data-card-id]',
  idAttribute: 'data-card-id',
  disabled: () => !store.canEdit.value,
  onMove: async ({ id, toListId, toIndex }) => {
    if (!toListId) {
      return;
    }
    try {
      await store.moveCard(id, toListId, toIndex);
    } catch (error) {
      toast.add({ title: 'Could not move card', description: getErrorMessage(error), color: 'error' });
    }
  },
});

const actions: DropdownMenuItem[] = [
  { label: 'Rename', icon: 'i-lucide-pencil', onSelect: startRename },
  { label: 'Delete', icon: 'i-lucide-trash-2', color: 'error', onSelect: () => (deleteOpen.value = true) },
];

function keepRenameFocus(event: Event) {
  if (renaming.value) {
    event.preventDefault();
  }
}

function startRename() {
  if (!store.canEdit.value) {
    return;
  }
  newTitle.value = props.column.title;
  renaming.value = true;
}

async function submitRename() {
  const title = newTitle.value.trim();
  if (!title || title === props.column.title) {
    renaming.value = false;
    return;
  }
  try {
    await store.renameColumn(props.column.id, title);
    renaming.value = false;
  } catch (error) {
    toast.add({ title: 'Could not rename column', description: getErrorMessage(error), color: 'error' });
  }
}

async function confirmDelete() {
  deleting.value = true;
  try {
    await store.deleteColumn(props.column.id);
    deleteOpen.value = false;
  } catch (error) {
    toast.add({ title: 'Could not delete column', description: getErrorMessage(error), color: 'error' });
  } finally {
    deleting.value = false;
  }
}

async function submitCard() {
  if (!cardTitle.value.trim()) {
    return;
  }
  savingCard.value = true;
  try {
    await store.createCard(props.column.id, cardTitle.value);
    cardTitle.value = '';
  } catch (error) {
    toast.add({ title: 'Could not add card', description: getErrorMessage(error), color: 'error' });
  } finally {
    savingCard.value = false;
  }
}

function cancelCard() {
  addingCard.value = false;
  cardTitle.value = '';
}
</script>

<template>
  <section :data-column-id="column.id" class="flex max-h-full w-72 shrink-0 flex-col rounded-lg bg-elevated">
    <header class="flex items-center justify-between gap-2 p-3">
      <UIcon
        v-if="store.canEdit.value"
        data-column-handle
        name="i-lucide-grip-vertical"
        class="size-4 shrink-0 cursor-grab text-muted active:cursor-grabbing"
        aria-label="Drag column"
      />
      <form v-if="renaming" class="flex-1" @submit.prevent="submitRename">
        <UInput
          v-model="newTitle"
          size="sm"
          autofocus
          class="w-full"
          @blur="submitRename"
          @keydown.esc="renaming = false"
        />
      </form>
      <h2 v-else class="flex-1 truncate font-semibold" @dblclick="startRename">
        {{ column.title }}
        <span class="ml-1 text-sm font-normal text-muted">{{ column.cards.length }}</span>
      </h2>
      <UDropdownMenu v-if="store.canEdit.value" :items="actions" :content="{ onCloseAutoFocus: keepRenameFocus }">
        <UButton icon="i-lucide-ellipsis" variant="ghost" color="neutral" size="xs" aria-label="Column actions" />
      </UDropdownMenu>
    </header>

    <div ref="cardList" :data-list-id="column.id" class="min-h-10 flex-1 space-y-2 overflow-y-auto px-3">
      <BoardCardItem v-for="card in column.cards" :key="card.id" :data-card-id="card.id" :card="card" />
    </div>

    <div v-if="store.canEdit.value" class="p-3">
      <form v-if="addingCard" class="space-y-2" @submit.prevent="submitCard">
        <UInput v-model="cardTitle" placeholder="Card title" autofocus class="w-full" @keydown.esc="cancelCard" />
        <div class="flex gap-2">
          <UButton type="submit" size="sm" :loading="savingCard">Add</UButton>
          <UButton size="sm" variant="ghost" color="neutral" @click="cancelCard">Cancel</UButton>
        </div>
      </form>
      <UButton v-else icon="i-lucide-plus" variant="ghost" color="neutral" size="sm" block @click="addingCard = true">
        Add card
      </UButton>
    </div>

    <ConfirmModal
      v-model:open="deleteOpen"
      title="Delete column?"
      :description="`“${column.title}” and its ${column.cards.length} card(s) will be deleted permanently.`"
      confirm-label="Delete"
      :loading="deleting"
      @confirm="confirmDelete"
    />
  </section>
</template>
