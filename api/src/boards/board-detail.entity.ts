import { CardEntity } from '../cards/card.entity.js';
import { ColumnEntity } from '../columns/column.entity.js';
import { BoardWithRoleEntity } from './board.entity.js';

export class ColumnWithCardsEntity extends ColumnEntity {
  cards: CardEntity[];
}

export class BoardDetailEntity extends BoardWithRoleEntity {
  columns: ColumnWithCardsEntity[];
}
