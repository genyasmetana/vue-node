import { ApiProperty } from '@nestjs/swagger';
import { BoardRole } from '../generated/prisma/enums.js';

export class BoardEntity {
  id: string;
  title: string;
  createdAt: Date;
  updatedAt: Date;
}

export class BoardWithRoleEntity extends BoardEntity {
  @ApiProperty({ enum: BoardRole, enumName: 'BoardRole' })
  role: BoardRole;
}
