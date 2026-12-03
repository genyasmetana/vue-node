import { Injectable, NotFoundException } from '@nestjs/common';
import { BoardsService } from '../boards/boards.service.js';
import { needsRebalance, positionAfter, rebalancedPosition } from '../common/position.js';
import type { Column } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateColumnDto } from './dto/create-column.dto.js';
import type { MoveColumnDto } from './dto/move-column.dto.js';
import type { UpdateColumnDto } from './dto/update-column.dto.js';

@Injectable()
export class ColumnsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly boards: BoardsService,
  ) {}

  async create(userId: string, boardId: string, dto: CreateColumnDto): Promise<Column> {
    await this.boards.findOwned(userId, boardId);
    const { _max } = await this.prisma.column.aggregate({ where: { boardId }, _max: { position: true } });
    return this.prisma.column.create({
      data: { boardId, title: dto.title, position: positionAfter(_max.position) },
    });
  }

  async update(userId: string, columnId: string, dto: UpdateColumnDto): Promise<Column> {
    await this.findOwned(userId, columnId);
    return this.prisma.column.update({ where: { id: columnId }, data: dto });
  }

  move(userId: string, columnId: string, dto: MoveColumnDto): Promise<Column[]> {
    return this.prisma.$transaction(async (tx) => {
      const column = await tx.column.findFirst({ where: { id: columnId, board: { ownerId: userId } } });
      if (!column) {
        throw new NotFoundException('Column not found');
      }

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
  }

  async remove(userId: string, columnId: string): Promise<void> {
    await this.findOwned(userId, columnId);
    await this.prisma.column.delete({ where: { id: columnId } });
  }

  async findOwned(userId: string, columnId: string): Promise<Column> {
    const column = await this.prisma.column.findFirst({ where: { id: columnId, board: { ownerId: userId } } });
    if (!column) {
      throw new NotFoundException('Column not found');
    }
    return column;
  }
}
