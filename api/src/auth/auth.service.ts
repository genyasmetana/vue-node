import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { toUserEntity } from '../users/user.types.js';
import { UsersService } from '../users/users.service.js';
import type { AccessTokenPayload, AuthResult, AuthTokens } from './auth.types.js';
import type { LoginDto } from './dto/login.dto.js';
import type { RegisterDto } from './dto/register.dto.js';
import { SessionsService } from './sessions.service.js';

@Injectable()
export class AuthService {
  private readonly dummyHash = argon2.hash('dummy-password-for-constant-time-login');

  constructor(
    private readonly users: UsersService,
    private readonly sessions: SessionsService,
    private readonly jwt: JwtService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResult> {
    const passwordHash = await argon2.hash(dto.password);
    const user = await this.users.create({
      email: dto.email,
      name: dto.name,
      passwordHash,
    });
    const refreshToken = await this.sessions.create(user.id);
    return {
      user: toUserEntity(user),
      tokens: await this.withAccessToken(user.id, refreshToken),
    };
  }

  async login(dto: LoginDto): Promise<AuthResult> {
    const user = await this.users.findByEmail(dto.email);
    const hash = user?.passwordHash ?? (await this.dummyHash);
    const passwordMatches = await argon2.verify(hash, dto.password);
    if (!user || !passwordMatches) {
      throw new UnauthorizedException('Invalid email or password');
    }
    const refreshToken = await this.sessions.create(user.id);
    return {
      user: toUserEntity(user),
      tokens: await this.withAccessToken(user.id, refreshToken),
    };
  }

  async refresh(refreshToken: string): Promise<AuthTokens> {
    const rotated = await this.sessions.rotate(refreshToken);
    return this.withAccessToken(rotated.userId, rotated.refreshToken);
  }

  logout(refreshToken: string): Promise<void> {
    return this.sessions.revoke(refreshToken);
  }

  private async withAccessToken(userId: string, refreshToken: string): Promise<AuthTokens> {
    const payload: AccessTokenPayload = { sub: userId };
    return { accessToken: await this.jwt.signAsync(payload), refreshToken };
  }
}
