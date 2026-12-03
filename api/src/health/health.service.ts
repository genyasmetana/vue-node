import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { HealthStatus } from './health-status.entity.js';

@Injectable()
export class HealthService {
  private readonly logger = new Logger(HealthService.name);

  constructor(private readonly prisma: PrismaService) {}

  async check(): Promise<HealthStatus> {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return { status: 'ok', db: 'up' };
    } catch (error) {
      const reason = (error as Error).message.trim().split('\n').at(-1);
      this.logger.warn(`Database check failed: ${reason}`);
      return { status: 'error', db: 'down' };
    }
  }
}
