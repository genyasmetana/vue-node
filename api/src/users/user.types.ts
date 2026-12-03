import type { User } from '../generated/prisma/client.js';
import type { UserEntity } from './user.entity.js';

export function toUserEntity(user: User): UserEntity {
  return { id: user.id, email: user.email, name: user.name, createdAt: user.createdAt };
}
