import { Injectable, NotFoundException } from '@nestjs/common';
import { BoardAccessService } from '../boards/board-access.service.js';
import { ColumnsService } from '../columns/columns.service.js';
import { needsRebalance, positionAfter, rebalancedPosition } from '../common/position.js';
import type { BoardRole, Card } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { BoardEventsService } from '../realtime/board-events.service.js';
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
    private readonly access: BoardAccessService,
    private readonly events: BoardEventsService,
  ) {}

  async create(userId: string, columnId: string, dto: CreateCardDto): Promise<Card> {
    const column = await this.columns.findForUser(userId, columnId, 'editor');
    const { _max } = await this.prisma.card.aggregate({ where: { columnId }, _max: { position: true } });
    const card = await this.prisma.card.create({
      data: {
        columnId,
        boardId: column.boardId,
        title: dto.title,
        description: emptyToNull(dto.description),
        dueAt: dto.dueAt,
        position: positionAfter(_max.position),
      },
    });
    this.events.emit(card.boardId, { type: 'card.created', card });
    return card;
  }

  async update(userId: string, cardId: string, dto: UpdateCardDto): Promise<Card> {
    await this.findForUser(userId, cardId, 'editor');
    const card = await this.prisma.card.update({
      where: { id: cardId },
      data: { title: dto.title, description: emptyToNull(dto.description), dueAt: dto.dueAt },
    });
    this.events.emit(card.boardId, { type: 'card.updated', card });
    return card;
  }

  async move(userId: string, cardId: string, dto: MoveCardDto): Promise<Card[]> {
    const card = await this.findForUser(userId, cardId, 'editor');
    const cards = await this.prisma.$transaction(async (tx) => {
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
    this.events.emit(card.boardId, { type: 'cards.moved', columnId: dto.columnId, cards });
    return cards;
  }

  async remove(userId: string, cardId: string): Promise<void> {
    const card = await this.findForUser(userId, cardId, 'editor');
    await this.prisma.card.delete({ where: { id: cardId } });
    this.events.emit(card.boardId, { type: 'card.deleted', cardId });
  }

  async findForUser(userId: string, cardId: string, minRole: BoardRole): Promise<Card> {
    const card = await this.prisma.card.findUnique({ where: { id: cardId } });
    if (!card) {
      throw new NotFoundException('Card not found');
    }
    await this.access.require(userId, card.boardId, minRole).catch((error: unknown) => {
      throw error instanceof NotFoundException ? new NotFoundException('Card not found') : error;
    });
    return card;
  }
}
