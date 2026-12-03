import type { components } from './api';

type Schemas = components['schemas'];

export type User = Schemas['UserEntity'];
export type Board = Schemas['BoardEntity'];
export type BoardDetail = Schemas['BoardDetailEntity'];
export type Column = Schemas['ColumnEntity'];
export type ColumnWithCards = Schemas['ColumnWithCardsEntity'];
export type Card = Schemas['CardEntity'];
export type HealthStatus = Schemas['HealthStatus'];
export type LoginInput = Schemas['LoginDto'];
export type RegisterInput = Schemas['RegisterDto'];
export type CreateBoardInput = Schemas['CreateBoardDto'];
export type UpdateBoardInput = Schemas['UpdateBoardDto'];
export type CreateColumnInput = Schemas['CreateColumnDto'];
export type CreateCardInput = Schemas['CreateCardDto'];
export type UpdateCardInput = Schemas['UpdateCardDto'];
export type MoveColumnInput = Schemas['MoveColumnDto'];
export type MoveCardInput = Schemas['MoveCardDto'];
