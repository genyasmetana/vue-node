import { AsyncLocalStorage } from 'node:async_hooks';
import type { NextFunction, Request, Response } from 'express';

export const SOCKET_ID_HEADER = 'x-socket-id';

interface RequestContext {
  socketId?: string;
}

const storage = new AsyncLocalStorage<RequestContext>();

export function requestContextMiddleware(req: Request, _res: Response, next: NextFunction): void {
  const socketId = req.header(SOCKET_ID_HEADER);
  storage.run({ socketId: socketId || undefined }, next);
}

export function currentSocketId(): string | undefined {
  return storage.getStore()?.socketId;
}
