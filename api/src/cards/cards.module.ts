import { Module } from '@nestjs/common';
import { BoardsModule } from '../boards/boards.module.js';
import { ColumnsModule } from '../columns/columns.module.js';
import { CardsController } from './cards.controller.js';
import { CardsService } from './cards.service.js';

@Module({
  imports: [BoardsModule, ColumnsModule],
  controllers: [CardsController],
  providers: [CardsService],
})
export class CardsModule {}
