import type { BoardBase, Card, Column, Member } from './models';

export type BoardEvent =
  | { type: 'board.updated'; board: BoardBase }
  | { type: 'board.deleted'; boardId: string }
  | { type: 'column.created'; column: Column }
  | { type: 'column.updated'; column: Column }
  | { type: 'column.deleted'; columnId: string }
  | { type: 'columns.reordered'; columns: Column[] }
  | { type: 'card.created'; card: Card }
  | { type: 'card.updated'; card: Card }
  | { type: 'card.deleted'; cardId: string }
  | { type: 'cards.moved'; columnId: string; cards: Card[] }
  | { type: 'member.added'; member: Member }
  | { type: 'member.updated'; member: Member }
  | { type: 'member.removed'; userId: string };
