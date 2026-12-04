import { io, type Socket } from 'socket.io-client';

export const SOCKET_ID_HEADER = 'x-socket-id';

let socket: Socket | null = null;

export function getSocket(): Socket {
  socket ??= io({ path: '/socket.io', transports: ['websocket'], autoConnect: false });
  return socket;
}

export function currentSocketId(): string | undefined {
  return socket?.connected ? socket.id : undefined;
}
