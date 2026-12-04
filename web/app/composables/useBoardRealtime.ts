import type { BoardEvent } from '~/types/realtime';

interface RealtimeHandlers {
  onEvent: (event: BoardEvent) => void;
  onResync: () => Promise<void> | void;
}

type JoinResult = { ok: true } | { ok: false; error: string };

export function useBoardRealtime(boardId: string, handlers: RealtimeHandlers): void {
  const { $api } = useNuxtApp();
  let joinedBefore = false;
  let retriedAuth = false;

  async function join(): Promise<void> {
    const result = (await getSocket().emitWithAck('board:join', { boardId })) as JoinResult;
    if (!result.ok) {
      return;
    }
    retriedAuth = false;
    if (joinedBefore) {
      await handlers.onResync();
    }
    joinedBefore = true;
  }

  async function onConnectError(): Promise<void> {
    const socket = getSocket();
    if (socket.active || retriedAuth) {
      return;
    }
    retriedAuth = true;
    try {
      await $api('/api/auth/me');
      socket.connect();
    } catch {
      return;
    }
  }

  onMounted(() => {
    const socket = getSocket();
    socket.on('connect', join);
    socket.on('connect_error', onConnectError);
    socket.on('board:event', handlers.onEvent);
    socket.connect();
  });

  onBeforeUnmount(() => {
    const socket = getSocket();
    socket.off('connect', join);
    socket.off('connect_error', onConnectError);
    socket.off('board:event', handlers.onEvent);
    socket.disconnect();
  });
}
