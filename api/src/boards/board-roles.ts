import type { BoardRole } from '../generated/prisma/client.js';

const ROLE_RANK: Record<BoardRole, number> = {
  viewer: 1,
  editor: 2,
  owner: 3,
};

export function hasRole(role: BoardRole, minRole: BoardRole): boolean {
  return ROLE_RANK[role] >= ROLE_RANK[minRole];
}
