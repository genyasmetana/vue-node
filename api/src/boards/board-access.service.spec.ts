import { ForbiddenException, NotFoundException } from '@nestjs/common';
import type { BoardMember, BoardRole } from '../generated/prisma/client.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import { BoardAccessService } from './board-access.service.js';

describe('BoardAccessService.require', () => {
  const board = '0190a6f0-0000-7000-8000-0000000000b1';
  const ann = '0190a6f0-0000-7000-8000-00000000000a';
  const bob = '0190a6f0-0000-7000-8000-00000000000b';
  const stranger = '0190a6f0-0000-7000-8000-00000000000c';

  const member = (userId: string, role: BoardRole): BoardMember => ({ boardId: board, userId, role, createdAt: new Date() });
  const members = [member(ann, 'owner'), member(bob, 'viewer')];

  type Where = { where: { boardId_userId: { boardId: string; userId: string } } };
  const find = ({ where }: Where) =>
    Promise.resolve(
      members.find((m) => m.boardId === where.boardId_userId.boardId && m.userId === where.boardId_userId.userId) ?? null,
    );
  const prisma = { boardMember: { findUnique: vi.fn(find), findFirst: vi.fn(find) } };
  const access = new BoardAccessService(prisma as unknown as PrismaService);

  it('returns the membership when the role is high enough', async () => {
    await expect(access.require(ann, board, 'owner')).resolves.toMatchObject({ userId: ann, role: 'owner' });
    await expect(access.require(ann, board, 'viewer')).resolves.toMatchObject({ userId: ann });
    await expect(access.require(bob, board, 'viewer')).resolves.toMatchObject({ userId: bob, role: 'viewer' });
  });

  it('responds 403 when the member has a lower role', async () => {
    await expect(access.require(bob, board, 'editor')).rejects.toThrow(ForbiddenException);
  });

  it('responds 404 for someone who is not a member, same as for a missing board', async () => {
    await expect(access.require(stranger, board, 'viewer')).rejects.toThrow(NotFoundException);
    await expect(access.require(ann, '0190a6f0-0000-7000-8000-0000000000ff', 'viewer')).rejects.toThrow(
      NotFoundException,
    );
  });
});
