import { UnauthorizedException } from '@nestjs/common';
import type { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import type { User } from '../generated/prisma/client.js';
import type { UsersService } from '../users/users.service.js';
import { AuthService } from './auth.service.js';
import type { SessionsService } from './sessions.service.js';

describe('AuthService.login', () => {
  const users = { findByEmail: vi.fn() };
  const sessions = { create: vi.fn() };
  const jwt = { signAsync: vi.fn() };
  const service = new AuthService(
    users as unknown as UsersService,
    sessions as unknown as SessionsService,
    jwt as unknown as JwtService,
  );

  let user: User;

  beforeAll(async () => {
    user = {
      id: '0190a6f0-0000-7000-8000-000000000001',
      email: 'ann@example.com',
      name: 'Ann',
      passwordHash: await argon2.hash('correct-password'),
      createdAt: new Date('2026-11-30T10:00:00Z'),
    };
  });

  beforeEach(() => {
    vi.resetAllMocks();
    sessions.create.mockResolvedValue('refresh-token');
    jwt.signAsync.mockResolvedValue('access-token');
  });

  it('returns the public user and both tokens for correct credentials', async () => {
    users.findByEmail.mockResolvedValue(user);

    const result = await service.login({ email: user.email, password: 'correct-password' });

    expect(result).toEqual({
      user: { id: user.id, email: user.email, name: user.name, createdAt: user.createdAt },
      tokens: { accessToken: 'access-token', refreshToken: 'refresh-token' },
    });
    expect(sessions.create).toHaveBeenCalledWith(user.id);
    expect(jwt.signAsync).toHaveBeenCalledWith({ sub: user.id });
  });

  it('rejects a wrong password without creating a session', async () => {
    users.findByEmail.mockResolvedValue(user);

    await expect(service.login({ email: user.email, password: 'wrong-password' })).rejects.toThrow(
      UnauthorizedException,
    );
    expect(sessions.create).not.toHaveBeenCalled();
  });

  it('rejects an unknown email without creating a session', async () => {
    users.findByEmail.mockResolvedValue(null);

    await expect(service.login({ email: 'nobody@example.com', password: 'whatever' })).rejects.toThrow(
      UnauthorizedException,
    );
    expect(sessions.create).not.toHaveBeenCalled();
  });

  it('gives the same answer for an unknown email and a wrong password', async () => {
    users.findByEmail.mockResolvedValue(user);
    const wrongPassword = await service.login({ email: user.email, password: 'nope' }).catch((e: Error) => e);

    users.findByEmail.mockResolvedValue(null);
    const unknownEmail = await service.login({ email: 'nobody@example.com', password: 'nope' }).catch((e: Error) => e);

    expect(unknownEmail).toBeInstanceOf(UnauthorizedException);
    expect((unknownEmail as UnauthorizedException).getResponse()).toEqual(
      (wrongPassword as UnauthorizedException).getResponse(),
    );
  });
});
