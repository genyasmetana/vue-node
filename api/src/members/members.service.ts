import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { BoardAccessService } from '../boards/board-access.service.js';
import { type BoardMember, Prisma, type User } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { BoardEventsService } from '../realtime/board-events.service.js';
import { UsersService } from '../users/users.service.js';
import type { AddMemberDto } from './dto/add-member.dto.js';
import type { UpdateMemberDto } from './dto/update-member.dto.js';
import type { MemberEntity } from './member.entity.js';

function toMember(member: BoardMember & { user: User }): MemberEntity {
  return {
    userId: member.userId,
    name: member.user.name,
    email: member.user.email,
    role: member.role,
    createdAt: member.createdAt,
  };
}

@Injectable()
export class MembersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: BoardAccessService,
    private readonly users: UsersService,
    private readonly events: BoardEventsService,
  ) {}

  async list(userId: string, boardId: string): Promise<MemberEntity[]> {
    await this.access.require(userId, boardId, 'viewer');
    const members = await this.prisma.boardMember.findMany({
      where: { boardId },
      include: { user: true },
      orderBy: [{ role: 'asc' }, { createdAt: 'asc' }],
    });
    return members.map(toMember);
  }

  async add(userId: string, boardId: string, dto: AddMemberDto): Promise<MemberEntity> {
    await this.access.require(userId, boardId, 'owner');
    const user = await this.users.findByEmail(dto.email);
    if (!user) {
      throw new NotFoundException('No user is registered with this email');
    }
    try {
      const member = toMember(
        await this.prisma.boardMember.create({ data: { boardId, userId: user.id, role: dto.role }, include: { user: true } }),
      );
      this.events.emit(boardId, { type: 'member.added', member });
      return member;
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('This user is already a member of the board');
      }
      throw error;
    }
  }

  async updateRole(userId: string, boardId: string, targetUserId: string, dto: UpdateMemberDto): Promise<MemberEntity> {
    await this.access.require(userId, boardId, 'owner');
    await this.findChangeable(boardId, targetUserId);
    const member = toMember(
      await this.prisma.boardMember.update({
        where: { boardId_userId: { boardId, userId: targetUserId } },
        data: { role: dto.role },
        include: { user: true },
      }),
    );
    this.events.emit(boardId, { type: 'member.updated', member });
    return member;
  }

  async remove(userId: string, boardId: string, targetUserId: string): Promise<void> {
    if (targetUserId === userId) {
      await this.access.require(userId, boardId, 'viewer');
    } else {
      await this.access.require(userId, boardId, 'owner');
    }
    await this.findChangeable(boardId, targetUserId);
    await this.prisma.boardMember.delete({ where: { boardId_userId: { boardId, userId: targetUserId } } });
    this.events.emit(boardId, { type: 'member.removed', userId: targetUserId });
    await this.events.removeUserFromBoard(boardId, targetUserId);
  }

  private async findChangeable(boardId: string, userId: string): Promise<BoardMember> {
    const member = await this.prisma.boardMember.findUnique({ where: { boardId_userId: { boardId, userId } } });
    if (!member) {
      throw new NotFoundException('Member not found');
    }
    if (member.role === 'owner') {
      throw new BadRequestException("The board owner can't be changed or removed");
    }
    return member;
  }
}
