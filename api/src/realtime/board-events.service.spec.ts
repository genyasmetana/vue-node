import type { Request, Response } from 'express';
import type { Server } from 'socket.io';
import { requestContextMiddleware } from '../common/request-context.js';
import { BoardEventsService } from './board-events.service.js';
import type { BoardEvent } from './board-events.js';

function fakeServer() {
  const emit = vi.fn();
  const except = vi.fn(() => ({ emit }));
  const to = vi.fn(() => ({ emit, except }));
  return { server: { to } as unknown as Server, to, except, emit };
}

function runInRequest(socketId: string | undefined, fn: () => void): void {
  const req = { header: () => socketId } as unknown as Request;
  requestContextMiddleware(req, {} as Response, fn);
}

describe('BoardEventsService', () => {
  const event: BoardEvent = { type: 'card.deleted', cardId: 'c1' };

  it('does nothing before the gateway attaches a server', () => {
    expect(() => new BoardEventsService().emit('b1', event)).not.toThrow();
  });

  it('emits to the board room', () => {
    const { server, to, except, emit } = fakeServer();
    const service = new BoardEventsService();
    service.attach(server);

    runInRequest(undefined, () => service.emit('b1', event));

    expect(to).toHaveBeenCalledWith('board:b1');
    expect(except).not.toHaveBeenCalled();
    expect(emit).toHaveBeenCalledWith('board:event', event);
  });

  it('skips the socket that made the change', () => {
    const { server, except, emit } = fakeServer();
    const service = new BoardEventsService();
    service.attach(server);

    runInRequest('socket-1', () => service.emit('b1', event));

    expect(except).toHaveBeenCalledWith('socket-1');
    expect(emit).toHaveBeenCalledWith('board:event', event);
  });
});
