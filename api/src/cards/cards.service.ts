import { Injectable, NotFoundException } from '@nestjs/common';
import { ColumnsService } from '../columns/columns.service.js';
import { needsRebalance, positionAfter, rebalancedPosition } from '../common/position.js';
import type { Card } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateCardDto } from './dto/create-card.dto.js';
import type { MoveCardDto } from './dto/move-card.dto.js';
import type { UpdateCardDto } from './dto/update-card.dto.js';

function emptyToNull(value: string | null | undefined): string | null | undefined {
  return value === '' ? null : value;
}

@Injectable()
export class CardsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly columns: ColumnsService,
  ) {}

  async create(userId: string, columnId: string, dto: CreateCardDto): Promise<Card> {
    const column = await this.columns.findOwned(userId, columnId);
    const { _max } = await this.prisma.card.aggregate({ where: { columnId }, _max: { position: true } });
    return this.prisma.card.create({
      data: {
        columnId,
        boardId: column.boardId,
        title: dto.title,
        description: emptyToNull(dto.description),
        dueAt: dto.dueAt,
        position: positionAfter(_max.position),
      },
    });
  }

  async update(userId: string, cardId: string, dto: UpdateCardDto): Promise<Card> {
    await this.findOwned(userId, cardId);
    return this.prisma.card.update({
      where: { id: cardId },
      data: { title: dto.title, description: emptyToNull(dto.description), dueAt: dto.dueAt },
    });
  }

  move(userId: string, cardId: string, dto: MoveCardDto): Promise<Card[]> {
    return this.prisma.$transaction(async (tx) => {
      const card = await tx.card.findFirst({ where: { id: cardId, board: { ownerId: userId } } });
      if (!card) {
        throw new NotFoundException('Card not found');
      }
      const column = await tx.column.findFirst({ where: { id: dto.columnId, boardId: card.boardId } });
      if (!column) {
        throw new NotFoundException('Column not found');
      }

      await tx.card.update({ where: { id: cardId }, data: { columnId: column.id, position: dto.position } });

      const cards = await tx.card.findMany({ where: { columnId: column.id }, orderBy: [{ position: 'asc' }, { id: 'asc' }] });
      if (!needsRebalance(cards.map((c) => c.position))) {
        return cards;
      }
      return Promise.all(
        cards.map((c, index) => tx.card.update({ where: { id: c.id }, data: { position: rebalancedPosition(index) } })),
      );
    });
  }

  async remove(userId: string, cardId: string): Promise<void> {
    await this.findOwned(userId, cardId);
    await this.prisma.card.delete({ where: { id: cardId } });
  }

  async findOwned(userId: string, cardId: string): Promise<Card> {
    const card = await this.prisma.card.findFirst({ where: { id: cardId, board: { ownerId: userId } } });
    if (!card) {
      throw new NotFoundException('Card not found');
    }
    return card;
  }
}
