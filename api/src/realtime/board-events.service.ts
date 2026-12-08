import { Injectable } from '@nestjs/common';
import type { Server } from 'socket.io';
import { currentSocketId } from '../common/request-context.js';
import { BOARD_EVENT, type BoardEvent, boardRoom } from './board-events.js';

@Injectable()
export class BoardEventsService {
  private server: Server | null = null;

  attach(server: Server): void {
    this.server = server;
  }

  emit(boardId: string, event: BoardEvent): void {
    if (!this.server) {
      return;
    }
    const origin = currentSocketId();
    const room = this.server.to(boardRoom(boardId));
    (origin ? room.except(origin) : room).emit(BOARD_EVENT, event);
  }

  async removeUserFromBoard(boardId: string, userId: string): Promise<void> {
    if (!this.server) {
      return;
    }
    const room = boardRoom(boardId);
    const sockets = await this.server.in(room).fetchSockets();
    for (const socket of sockets) {
      if ((socket.data as { userId?: string }).userId === userId) {
        socket.leave(room);
      }
    }
  }
}
