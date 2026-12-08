import type { Board, Card, Column } from '../generated/prisma/client.js';
import type { MemberEntity } from '../members/member.entity.js';

export const BOARD_EVENT = 'board:event';

export function boardRoom(boardId: string): string {
  return `board:${boardId}`;
}

export type BoardEvent =
  | { type: 'board.updated'; board: Board }
  | { type: 'board.deleted'; boardId: string }
  | { type: 'column.created'; column: Column }
  | { type: 'column.updated'; column: Column }
  | { type: 'column.deleted'; columnId: string }
  | { type: 'columns.reordered'; columns: Column[] }
  | { type: 'card.created'; card: Card }
  | { type: 'card.updated'; card: Card }
  | { type: 'card.deleted'; cardId: string }
  | { type: 'cards.moved'; columnId: string; cards: Card[] }
  | { type: 'member.added'; member: MemberEntity }
  | { type: 'member.updated'; member: MemberEntity }
  | { type: 'member.removed'; userId: string };
