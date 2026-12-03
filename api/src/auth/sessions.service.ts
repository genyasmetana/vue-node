import { createHash, randomBytes } from 'node:crypto';
import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { EnvironmentVariables } from '../config/env.validation.js';
import { PrismaService } from '../prisma/prisma.service.js';

const REUSE_GRACE_PERIOD_MS = 10_000;

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

@Injectable()
export class SessionsService {
  private readonly logger = new Logger(SessionsService.name);
  private readonly ttlMs: number;

  constructor(
    private readonly prisma: PrismaService,
    config: ConfigService<EnvironmentVariables, true>,
  ) {
    this.ttlMs = config.get('REFRESH_TOKEN_TTL_DAYS', { infer: true }) * 24 * 60 * 60 * 1000;
  }

  async create(userId: string): Promise<string> {
    const refreshToken = randomBytes(32).toString('base64url');
    await this.prisma.session.create({
      data: {
        userId,
        refreshTokenHash: hashToken(refreshToken),
        expiresAt: new Date(Date.now() + this.ttlMs),
      },
    });
    return refreshToken;
  }

  async rotate(refreshToken: string): Promise<{ userId: string; refreshToken: string }> {
    const session = await this.prisma.session.findUnique({
      where: { refreshTokenHash: hashToken(refreshToken) },
    });
    const now = new Date();

    if (!session || session.expiresAt <= now) {
      throw new UnauthorizedException();
    }

    if (session.revokedAt) {
      if (now.getTime() - session.revokedAt.getTime() > REUSE_GRACE_PERIOD_MS) {
        this.logger.warn(`Refresh token reuse detected for user ${session.userId}, revoking all sessions`);
        await this.revokeAllForUser(session.userId);
      }
      throw new UnauthorizedException();
    }

    const { count } = await this.prisma.session.updateMany({
      where: { id: session.id, revokedAt: null },
      data: { revokedAt: now },
    });
    if (count === 0) {
      throw new UnauthorizedException();
    }

    return { userId: session.userId, refreshToken: await this.create(session.userId) };
  }

  async revoke(refreshToken: string): Promise<void> {
    await this.prisma.session.updateMany({
      where: { refreshTokenHash: hashToken(refreshToken), revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  private async revokeAllForUser(userId: string): Promise<void> {
    await this.prisma.session.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
}
