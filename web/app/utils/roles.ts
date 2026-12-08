import type { BoardRole } from '~/types/models';

const ROLE_RANK: Record<BoardRole, number> = { viewer: 1, editor: 2, owner: 3 };

export const ROLE_LABELS: Record<BoardRole, string> = { owner: 'Owner', editor: 'Editor', viewer: 'Viewer' };

export function hasRole(role: BoardRole | undefined, minRole: BoardRole): boolean {
  return role !== undefined && ROLE_RANK[role] >= ROLE_RANK[minRole];
}
