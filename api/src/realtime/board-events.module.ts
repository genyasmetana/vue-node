import { Global, Module } from '@nestjs/common';
import { BoardEventsService } from './board-events.service.js';

@Global()
@Module({
  providers: [BoardEventsService],
  exports: [BoardEventsService],
})
export class BoardEventsModule {}
