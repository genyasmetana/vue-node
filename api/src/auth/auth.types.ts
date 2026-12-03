import type { Request } from 'express';
import type { UserEntity } from '../users/user.entity.js';

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface AuthResult {
  user: UserEntity;
  tokens: AuthTokens;
}

export interface AccessTokenPayload {
  sub: string;
}

export interface AuthUser {
  id: string;
}

export interface AuthenticatedRequest extends Request {
  user: AuthUser;
}
