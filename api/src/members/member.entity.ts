import { ApiProperty } from '@nestjs/swagger';
import { BoardRole } from '../generated/prisma/enums.js';

export class MemberEntity {
  userId: string;
  name: string;
  email: string;
  @ApiProperty({ enum: BoardRole, enumName: 'BoardRole' })
  role: BoardRole;
  createdAt: Date;
}
