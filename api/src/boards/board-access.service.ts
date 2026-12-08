import { ForbiddenException, Injectable, NotFoundException, NotImplementedException } from '@nestjs/common';
import type { BoardMember, BoardRole } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { hasRole } from './board-roles.js';

@Injectable()
export class BoardAccessService {
  constructor(private readonly prisma: PrismaService) {}

  async require(userId: string, boardId: string, minRole: BoardRole): Promise<BoardMember> {
    throw new NotImplementedException(`require(${userId}, ${boardId}, ${minRole}) is not implemented yet`);
  }
}
