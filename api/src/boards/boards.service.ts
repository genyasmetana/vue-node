import { Injectable } from '@nestjs/common';
import type { Board, BoardRole, Card, Column } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { BoardEventsService } from '../realtime/board-events.service.js';
import { BoardAccessService } from './board-access.service.js';
import type { CreateBoardDto } from './dto/create-board.dto.js';
import type { UpdateBoardDto } from './dto/update-board.dto.js';

export type BoardWithRole = Board & { role: BoardRole };
export type BoardDetail = BoardWithRole & { columns: (Column & { cards: Card[] })[] };

@Injectable()
export class BoardsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: BoardAccessService,
    private readonly events: BoardEventsService,
  ) {}

  async list(userId: string): Promise<BoardWithRole[]> {
    const memberships = await this.prisma.boardMember.findMany({
      where: { userId },
      include: { board: true },
      orderBy: { board: { createdAt: 'desc' } },
    });
    return memberships.map(({ board, role }) => ({ ...board, role }));
  }

  async create(userId: string, dto: CreateBoardDto): Promise<BoardWithRole> {
    const board = await this.prisma.board.create({
      data: { title: dto.title, members: { create: { userId, role: 'owner' } } },
    });
    return { ...board, role: 'owner' };
  }

  async getDetail(userId: string, boardId: string): Promise<BoardDetail> {
    const { role } = await this.access.require(userId, boardId, 'viewer');
    const board = await this.prisma.board.findUniqueOrThrow({
      where: { id: boardId },
      include: {
        columns: {
          orderBy: { position: 'asc' },
          include: { cards: { orderBy: { position: 'asc' } } },
        },
      },
    });
    return { ...board, role };
  }

  async update(userId: string, boardId: string, dto: UpdateBoardDto): Promise<BoardWithRole> {
    const { role } = await this.access.require(userId, boardId, 'owner');
    const board = await this.prisma.board.update({ where: { id: boardId }, data: dto });
    this.events.emit(boardId, { type: 'board.updated', board });
    return { ...board, role };
  }

  async remove(userId: string, boardId: string): Promise<void> {
    await this.access.require(userId, boardId, 'owner');
    await this.prisma.board.delete({ where: { id: boardId } });
    this.events.emit(boardId, { type: 'board.deleted', boardId });
  }
}
