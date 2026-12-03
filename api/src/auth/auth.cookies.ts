import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { CookieOptions, Request, Response } from 'express';
import type { EnvironmentVariables } from '../config/env.validation.js';
import type { AuthTokens } from './auth.types.js';

export const ACCESS_COOKIE = 'access_token';
export const REFRESH_COOKIE = 'refresh_token';

@Injectable()
export class AuthCookies {
  private readonly base: CookieOptions;
  private readonly accessMaxAgeMs: number;
  private readonly refreshMaxAgeMs: number;

  constructor(config: ConfigService<EnvironmentVariables, true>) {
    this.base = {
      httpOnly: true,
      sameSite: 'lax',
      secure: config.get('NODE_ENV', { infer: true }) === 'production',
      path: '/',
    };
    this.accessMaxAgeMs = config.get('ACCESS_TOKEN_TTL_SECONDS', { infer: true }) * 1000;
    this.refreshMaxAgeMs = config.get('REFRESH_TOKEN_TTL_DAYS', { infer: true }) * 24 * 60 * 60 * 1000;
  }

  set(res: Response, tokens: AuthTokens): void {
    res.cookie(ACCESS_COOKIE, tokens.accessToken, { ...this.base, maxAge: this.accessMaxAgeMs });
    res.cookie(REFRESH_COOKIE, tokens.refreshToken, { ...this.base, maxAge: this.refreshMaxAgeMs });
  }

  clear(res: Response): void {
    res.clearCookie(ACCESS_COOKIE, this.base);
    res.clearCookie(REFRESH_COOKIE, this.base);
  }

  readAccessToken(req: Request): string | undefined {
    return (req.cookies as Record<string, string> | undefined)?.[ACCESS_COOKIE];
  }

  readRefreshToken(req: Request): string | undefined {
    return (req.cookies as Record<string, string> | undefined)?.[REFRESH_COOKIE];
  }
}
