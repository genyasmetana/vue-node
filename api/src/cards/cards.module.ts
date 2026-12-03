import { Module } from '@nestjs/common';
import { ColumnsModule } from '../columns/columns.module.js';
import { CardsController } from './cards.controller.js';
import { CardsService } from './cards.service.js';

@Module({
  imports: [ColumnsModule],
  controllers: [CardsController],
  providers: [CardsService],
})
export class CardsModule {}
