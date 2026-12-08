import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { BoardMember, BoardRole } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { hasRole } from './board-roles.js';

@Injectable()
export class BoardAccessService {
  constructor(private readonly prisma: PrismaService) {}

  async require(userId: string, boardId: string, minRole: BoardRole): Promise<BoardMember> {
    const member = await this.prisma.boardMember.findUnique({ where: { boardId_userId: { boardId, userId } } });
    if (!member) {
      throw new NotFoundException('Board not found');
    }
    if (!hasRole(member.role, minRole)) {
      throw new ForbiddenException("You don't have permission to do this");
    }
    return member;
  }
}
