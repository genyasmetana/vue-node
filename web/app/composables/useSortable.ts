import Sortable from 'sortablejs';
import type { MaybeRefOrGetter, Ref } from 'vue';

export interface SortableMove {
  id: string;
  toListId: string | undefined;
  toIndex: number;
}

interface SortableOptions {
  idAttribute: string;
  draggable: string;
  group?: string;
  handle?: string;
  disabled?: MaybeRefOrGetter<boolean>;
  onMove: (move: SortableMove) => void;
}

export function useSortable(el: Readonly<Ref<HTMLElement | null>>, options: SortableOptions): void {
  watch(
    [el, () => toValue(options.disabled) ?? false] as const,
    ([node, disabled], _previous, onCleanup) => {
      if (!node) {
        return;
      }
      const sortable = Sortable.create(node, {
        disabled,
        group: options.group,
        draggable: options.draggable,
        handle: options.handle,
        animation: 150,
        ghostClass: 'opacity-40',
        onEnd(event) {
          const { item, from, to, oldIndex, oldDraggableIndex, newDraggableIndex } = event;
          if (from === to && oldDraggableIndex === newDraggableIndex) {
            return;
          }
          item.remove();
          from.insertBefore(item, from.children[oldIndex ?? 0] ?? null);

          const id = item.getAttribute(options.idAttribute);
          if (id && newDraggableIndex !== undefined) {
            options.onMove({ id, toListId: to.dataset.listId, toIndex: newDraggableIndex });
          }
        },
      });
      onCleanup(() => sortable.destroy());
    },
    { immediate: true, flush: 'post' },
  );
}
