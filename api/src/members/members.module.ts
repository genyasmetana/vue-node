import { Module } from '@nestjs/common';
import { BoardsModule } from '../boards/boards.module.js';
import { UsersModule } from '../users/users.module.js';
import { MembersController } from './members.controller.js';
import { MembersService } from './members.service.js';

@Module({
  imports: [BoardsModule, UsersModule],
  controllers: [MembersController],
  providers: [MembersService],
})
export class MembersModule {}
