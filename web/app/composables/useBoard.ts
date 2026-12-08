import type { InjectionKey, Ref } from 'vue';
import type {
  BoardDetail,
  Card,
  Column,
  ColumnWithCards,
  MoveCardInput,
  MoveColumnInput,
  UpdateCardInput,
} from '~/types/models';
import type { BoardEvent } from '~/types/realtime';

function createBoardStore(board: Ref<BoardDetail | undefined>) {
  const { $api } = useNuxtApp();
  const toast = useToast();
  const openedCardId = ref<string | null>(null);

  const auth = useAuthStore();

  const columns = computed<ColumnWithCards[]>(() => board.value?.columns ?? []);
  const role = computed(() => board.value?.role);
  const canEdit = computed(() => hasRole(role.value, 'editor'));
  const isOwner = computed(() => hasRole(role.value, 'owner'));
  const openedCard = computed(() => findCard(openedCardId.value));

  function findColumn(columnId: string): ColumnWithCards | undefined {
    return columns.value.find((column) => column.id === columnId);
  }

  function findCard(cardId: string | null): Card | undefined {
    for (const column of columns.value) {
      const card = column.cards.find((c) => c.id === cardId);
      if (card) {
        return card;
      }
    }
    return undefined;
  }

  function addColumn(column: Column): void {
    board.value?.columns.push({ ...column, cards: [] });
  }

  function updateColumn(column: Column): void {
    const existing = findColumn(column.id);
    if (existing) {
      Object.assign(existing, column);
    }
  }

  function removeColumn(columnId: string): void {
    if (board.value) {
      board.value.columns = board.value.columns.filter((column) => column.id !== columnId);
    }
  }

  function addCard(card: Card): void {
    const column = findColumn(card.columnId);
    if (column) {
      column.cards.push(card);
    }
  }

  function updateCard(card: Card): void {
    const existing = findCard(card.id);
    if (existing) {
      Object.assign(existing, card);
    }
  }

  function removeCard(cardId: string): void {
    for (const column of columns.value) {
      column.cards = column.cards.filter((card) => card.id !== cardId);
    }
  }

  function findCardLocation(cardId: string): { column: ColumnWithCards; index: number } | undefined {
    for (const column of columns.value) {
      const index = column.cards.findIndex((card) => card.id === cardId);
      if (index !== -1) {
        return { column, index };
      }
    }
    return undefined;
  }

  function applyColumnPositions(saved: Column[]): void {
    if (!board.value) {
      return;
    }
    for (const { id, position } of saved) {
      const column = findColumn(id);
      if (column) {
        column.position = position;
      }
    }
    board.value.columns.sort((a, b) => a.position - b.position);
  }

  async function createColumn(title: string): Promise<void> {
    addColumn(await $api<Column>(`/api/boards/${board.value?.id}/columns`, { method: 'POST', body: { title } }));
  }

  async function renameColumn(columnId: string, title: string): Promise<void> {
    updateColumn(await $api<Column>(`/api/columns/${columnId}`, { method: 'PATCH', body: { title } }));
  }

  async function deleteColumn(columnId: string): Promise<void> {
    await $api(`/api/columns/${columnId}`, { method: 'DELETE' });
    removeColumn(columnId);
  }

  async function createCard(columnId: string, title: string): Promise<void> {
    addCard(await $api<Card>(`/api/columns/${columnId}/cards`, { method: 'POST', body: { title } }));
  }

  async function saveCard(cardId: string, input: UpdateCardInput): Promise<void> {
    updateCard(await $api<Card>(`/api/cards/${cardId}`, { method: 'PATCH', body: input }));
  }

  async function deleteCard(cardId: string): Promise<void> {
    await $api(`/api/cards/${cardId}`, { method: 'DELETE' });
    removeCard(cardId);
  }

  async function moveColumn(columnId: string, toIndex: number): Promise<void> {
    const list = board.value?.columns;
    const fromIndex = list?.findIndex((column) => column.id === columnId) ?? -1;
    const column = list?.[fromIndex];
    if (!board.value || !list || !column || fromIndex === toIndex) {
      return;
    }

    const previousOrder = [...list];
    const previousPosition = column.position;

    list.splice(fromIndex, 1);
    column.position = positionAt(list, toIndex);
    list.splice(toIndex, 0, column);

    try {
      const body: MoveColumnInput = { position: column.position };
      applyColumnPositions(await $api<Column[]>(`/api/columns/${columnId}/move`, { method: 'PATCH', body }));
    } catch (error) {
      column.position = previousPosition;
      board.value.columns = previousOrder;
      throw error;
    }
  }

  async function moveCard(cardId: string, toColumnId: string, toIndex: number): Promise<void> {
    const from = findCardLocation(cardId);
    const target = findColumn(toColumnId);
    const card = from?.column.cards[from.index];
    if (!from || !target || !card) {
      return;
    }

    const previous = { position: card.position, columnId: card.columnId };

    from.column.cards.splice(from.index, 1);
    card.position = positionAt(target.cards, toIndex);
    card.columnId = toColumnId;
    target.cards.splice(toIndex, 0, card);

    try {
      const body: MoveCardInput = { columnId: toColumnId, position: card.position };
      target.cards = await $api<Card[]>(`/api/cards/${cardId}/move`, { method: 'PATCH', body });
    } catch (error) {
      target.cards = target.cards.filter((c) => c.id !== cardId);
      Object.assign(card, previous);
      from.column.cards.splice(from.index, 0, card);
      throw error;
    }
  }

  function upsertColumn(column: Column): void {
    if (findColumn(column.id)) {
      updateColumn(column);
    } else {
      addColumn(column);
    }
  }

  function upsertCard(card: Card): void {
    if (findCard(card.id)) {
      updateCard(card);
    } else {
      addCard(card);
    }
  }

  function replaceColumnCards(columnId: string, cards: Card[]): void {
    const movedIds = new Set(cards.map((card) => card.id));
    for (const column of columns.value) {
      if (column.id !== columnId) {
        column.cards = column.cards.filter((card) => !movedIds.has(card.id));
      }
    }
    const target = findColumn(columnId);
    if (target) {
      target.cards = cards;
    }
  }

  function handleBoardEvent(event: BoardEvent): void {
    switch (event.type) {
      case 'board.updated':
        if (board.value) {
          Object.assign(board.value, event.board);
        }
        break;
      case 'board.deleted':
        toast.add({ title: 'This board was deleted', color: 'warning' });
        void navigateTo('/boards');
        break;
      case 'column.created':
      case 'column.updated':
        upsertColumn(event.column);
        break;
      case 'column.deleted':
        removeColumn(event.columnId);
        break;
      case 'columns.reordered':
        applyColumnPositions(event.columns);
        break;
      case 'card.created':
      case 'card.updated':
        upsertCard(event.card);
        break;
      case 'card.deleted':
        removeCard(event.cardId);
        break;
      case 'cards.moved':
        replaceColumnCards(event.columnId, event.cards);
        break;
      case 'member.updated':
        if (board.value && event.member.userId === auth.user?.id) {
          board.value.role = event.member.role;
          toast.add({ title: `Your role is now ${ROLE_LABELS[event.member.role]}`, color: 'info' });
        }
        break;
      case 'member.removed':
        if (event.userId === auth.user?.id) {
          toast.add({ title: 'You were removed from this board', color: 'warning' });
          void navigateTo('/boards');
        }
        break;
      case 'member.added':
        break;
    }
  }

  function openCard(cardId: string): void {
    openedCardId.value = cardId;
  }

  function closeCard(): void {
    openedCardId.value = null;
  }

  return {
    board,
    columns,
    role,
    canEdit,
    isOwner,
    openedCard,
    createColumn,
    renameColumn,
    deleteColumn,
    createCard,
    saveCard,
    deleteCard,
    moveColumn,
    moveCard,
    handleBoardEvent,
    openCard,
    closeCard,
  };
}

type BoardStore = ReturnType<typeof createBoardStore>;

const BOARD_KEY: InjectionKey<BoardStore> = Symbol('board');

export function provideBoard(board: Ref<BoardDetail | undefined>): BoardStore {
  const store = createBoardStore(board);
  provide(BOARD_KEY, store);
  return store;
}

export function useBoard(): BoardStore {
  const store = inject(BOARD_KEY);
  if (!store) {
    throw new Error('useBoard() must be called inside a board page');
  }
  return store;
}
