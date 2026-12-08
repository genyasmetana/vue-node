import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import {
  ConnectedSocket,
  MessageBody,
  type OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
} from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import { ACCESS_COOKIE } from '../auth/auth.cookies.js';
import type { AccessTokenPayload } from '../auth/auth.types.js';
import { BoardAccessService } from '../boards/board-access.service.js';
import { parseCookies } from '../common/cookies.js';
import { BoardEventsService } from './board-events.service.js';
import { boardRoom } from './board-events.js';

interface SocketData {
  userId: string;
}

type AuthedSocket = Socket<Record<string, never>, Record<string, never>, Record<string, never>, SocketData>;

interface JoinPayload {
  boardId?: unknown;
}

type JoinResult = { ok: true } | { ok: false; error: string };

@WebSocketGateway()
export class RealtimeGateway implements OnGatewayInit {
  private readonly logger = new Logger(RealtimeGateway.name);

  constructor(
    private readonly jwt: JwtService,
    private readonly access: BoardAccessService,
    private readonly events: BoardEventsService,
  ) {}

  afterInit(server: Server): void {
    this.events.attach(server);
    server.use((socket, next) => {
      this.authenticate(socket as AuthedSocket)
        .then(() => next())
        .catch(() => next(new Error('Unauthorized')));
    });
  }

  @SubscribeMessage('board:join')
  async join(@ConnectedSocket() socket: AuthedSocket, @MessageBody() payload: JoinPayload): Promise<JoinResult> {
    if (typeof payload?.boardId !== 'string') {
      return { ok: false, error: 'boardId is required' };
    }
    try {
      await this.access.require(socket.data.userId, payload.boardId, 'viewer');
    } catch {
      return { ok: false, error: 'Board not found' };
    }
    for (const room of socket.rooms) {
      if (room.startsWith('board:')) {
        await socket.leave(room);
      }
    }
    await socket.join(boardRoom(payload.boardId));
    return { ok: true };
  }

  @SubscribeMessage('board:leave')
  async leave(@ConnectedSocket() socket: AuthedSocket, @MessageBody() payload: JoinPayload): Promise<void> {
    if (typeof payload?.boardId === 'string') {
      await socket.leave(boardRoom(payload.boardId));
    }
  }

  private async authenticate(socket: AuthedSocket): Promise<void> {
    const token = parseCookies(socket.handshake.headers.cookie)[ACCESS_COOKIE];
    if (!token) {
      throw new Error('No access token');
    }
    const payload = await this.jwt.verifyAsync<AccessTokenPayload>(token);
    socket.data.userId = payload.sub;
    this.logger.debug(`socket ${socket.id} connected as ${payload.sub}`);
  }
}
