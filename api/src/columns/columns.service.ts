import { Injectable, NotFoundException } from '@nestjs/common';
import { BoardAccessService } from '../boards/board-access.service.js';
import { needsRebalance, positionAfter, rebalancedPosition } from '../common/position.js';
import type { BoardRole, Column } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { BoardEventsService } from '../realtime/board-events.service.js';
import type { CreateColumnDto } from './dto/create-column.dto.js';
import type { MoveColumnDto } from './dto/move-column.dto.js';
import type { UpdateColumnDto } from './dto/update-column.dto.js';

@Injectable()
export class ColumnsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: BoardAccessService,
    private readonly events: BoardEventsService,
  ) {}

  async create(userId: string, boardId: string, dto: CreateColumnDto): Promise<Column> {
    await this.access.require(userId, boardId, 'editor');
    const { _max } = await this.prisma.column.aggregate({ where: { boardId }, _max: { position: true } });
    const column = await this.prisma.column.create({
      data: { boardId, title: dto.title, position: positionAfter(_max.position) },
    });
    this.events.emit(boardId, { type: 'column.created', column });
    return column;
  }

  async update(userId: string, columnId: string, dto: UpdateColumnDto): Promise<Column> {
    await this.findForUser(userId, columnId, 'editor');
    const column = await this.prisma.column.update({ where: { id: columnId }, data: dto });
    this.events.emit(column.boardId, { type: 'column.updated', column });
    return column;
  }

  async move(userId: string, columnId: string, dto: MoveColumnDto): Promise<Column[]> {
    const column = await this.findForUser(userId, columnId, 'editor');
    const columns = await this.prisma.$transaction(async (tx) => {
      await tx.column.update({ where: { id: columnId }, data: { position: dto.position } });

      const columns = await tx.column.findMany({
        where: { boardId: column.boardId },
        orderBy: [{ position: 'asc' }, { id: 'asc' }],
      });
      if (!needsRebalance(columns.map((c) => c.position))) {
        return columns;
      }
      return Promise.all(
        columns.map((c, index) => tx.column.update({ where: { id: c.id }, data: { position: rebalancedPosition(index) } })),
      );
    });
    this.events.emit(column.boardId, { type: 'columns.reordered', columns });
    return columns;
  }

  async remove(userId: string, columnId: string): Promise<void> {
    const column = await this.findForUser(userId, columnId, 'editor');
    await this.prisma.column.delete({ where: { id: columnId } });
    this.events.emit(column.boardId, { type: 'column.deleted', columnId });
  }

  async findForUser(userId: string, columnId: string, minRole: BoardRole): Promise<Column> {
    const column = await this.prisma.column.findUnique({ where: { id: columnId } });
    if (!column) {
      throw new NotFoundException('Column not found');
    }
    await this.access.require(userId, column.boardId, minRole).catch((error: unknown) => {
      throw error instanceof NotFoundException ? new NotFoundException('Column not found') : error;
    });
    return column;
  }
}
