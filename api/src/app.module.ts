import { type MiddlewareConsumer, Module, type NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_PIPE } from '@nestjs/core';
import cookieParser from 'cookie-parser';
import { AuthModule } from './auth/auth.module.js';
import { BoardsModule } from './boards/boards.module.js';
import { CardsModule } from './cards/cards.module.js';
import { ColumnsModule } from './columns/columns.module.js';
import { AllExceptionsFilter } from './common/all-exceptions.filter.js';
import { requestContextMiddleware } from './common/request-context.js';
import { RequestLoggerMiddleware } from './common/request-logger.middleware.js';
import { createValidationPipe } from './common/validation.js';
import { validateEnv } from './config/env.validation.js';
import { HealthModule } from './health/health.module.js';
import { MembersModule } from './members/members.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { BoardEventsModule } from './realtime/board-events.module.js';
import { RealtimeModule } from './realtime/realtime.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    PrismaModule,
    BoardEventsModule,
    HealthModule,
    AuthModule,
    BoardsModule,
    ColumnsModule,
    CardsModule,
    MembersModule,
    RealtimeModule,
  ],
  providers: [
    { provide: APP_PIPE, useFactory: createValidationPipe },
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(RequestLoggerMiddleware, cookieParser(), requestContextMiddleware).forRoutes('*path');
  }
}
