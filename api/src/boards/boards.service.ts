import { Injectable, NotFoundException } from '@nestjs/common';
import type { Board, Card, Column } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { BoardEventsService } from '../realtime/board-events.service.js';
import type { CreateBoardDto } from './dto/create-board.dto.js';
import type { UpdateBoardDto } from './dto/update-board.dto.js';

export type BoardDetail = Board & { columns: (Column & { cards: Card[] })[] };

@Injectable()
export class BoardsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly events: BoardEventsService,
  ) {}

  list(userId: string): Promise<Board[]> {
    return this.prisma.board.findMany({ where: { ownerId: userId }, orderBy: { createdAt: 'desc' } });
  }

  create(userId: string, dto: CreateBoardDto): Promise<Board> {
    return this.prisma.board.create({ data: { title: dto.title, ownerId: userId } });
  }

  async getDetail(userId: string, boardId: string): Promise<BoardDetail> {
    const board = await this.prisma.board.findFirst({
      where: { id: boardId, ownerId: userId },
      include: {
        columns: {
          orderBy: { position: 'asc' },
          include: { cards: { orderBy: { position: 'asc' } } },
        },
      },
    });
    if (!board) {
      throw new NotFoundException('Board not found');
    }
    return board;
  }

  async update(userId: string, boardId: string, dto: UpdateBoardDto): Promise<Board> {
    await this.findOwned(userId, boardId);
    const board = await this.prisma.board.update({ where: { id: boardId }, data: dto });
    this.events.emit(boardId, { type: 'board.updated', board });
    return board;
  }

  async remove(userId: string, boardId: string): Promise<void> {
    await this.findOwned(userId, boardId);
    await this.prisma.board.delete({ where: { id: boardId } });
    this.events.emit(boardId, { type: 'board.deleted', boardId });
  }

  async findOwned(userId: string, boardId: string): Promise<Board> {
    const board = await this.prisma.board.findFirst({ where: { id: boardId, ownerId: userId } });

    if (!board) {
      throw new NotFoundException();
    }
    return board;
  }
}
