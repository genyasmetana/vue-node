import type { components } from './api';

type Schemas = components['schemas'];

export type User = Schemas['UserEntity'];
export type BoardRole = Schemas['BoardRole'];
export type Board = Schemas['BoardWithRoleEntity'];
export type BoardBase = Omit<Board, 'role'>;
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
export type Member = Schemas['MemberEntity'];
export type AddMemberInput = Schemas['AddMemberDto'];
export type UpdateMemberInput = Schemas['UpdateMemberDto'];
