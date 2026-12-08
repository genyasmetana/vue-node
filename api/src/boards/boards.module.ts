import { Module } from '@nestjs/common';
import { BoardsController } from './boards.controller.js';
import { BoardAccessService } from './board-access.service.js';
import { BoardsService } from './boards.service.js';

@Module({
  controllers: [BoardsController],
  providers: [BoardsService, BoardAccessService],
  exports: [BoardsService, BoardAccessService],
})
export class BoardsModule {}
