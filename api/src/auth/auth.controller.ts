import { Body, Controller, Get, HttpCode, HttpStatus, Post, Req, Res, UnauthorizedException } from '@nestjs/common';
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { UserEntity } from '../users/user.entity.js';
import { toUserEntity } from '../users/user.types.js';
import { UsersService } from '../users/users.service.js';
import { AuthCookies } from './auth.cookies.js';
import { AuthService } from './auth.service.js';
import type { AuthUser } from './auth.types.js';
import { CurrentUser } from './current-user.decorator.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import { Public } from './public.decorator.js';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly users: UsersService,
    private readonly cookies: AuthCookies,
  ) {}

  @Public()
  @Post('register')
  async register(@Body() dto: RegisterDto, @Res({ passthrough: true }) res: Response): Promise<UserEntity> {
    const { user, tokens } = await this.auth.register(dto);
    this.cookies.set(res, tokens);
    return user;
  }

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Body() dto: LoginDto, @Res({ passthrough: true }) res: Response): Promise<UserEntity> {
    const { user, tokens } = await this.auth.login(dto);
    this.cookies.set(res, tokens);
    return user;
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.NO_CONTENT)
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response): Promise<void> {
    const refreshToken = this.cookies.readRefreshToken(req);
    if (!refreshToken) {
      throw new UnauthorizedException();
    }
    this.cookies.set(res, await this.auth.refresh(refreshToken));
  }

  @Public()
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response): Promise<void> {
    const refreshToken = this.cookies.readRefreshToken(req);
    if (refreshToken) {
      await this.auth.logout(refreshToken);
    }
    this.cookies.clear(res);
  }

  @ApiCookieAuth()
  @Get('me')
  async me(@CurrentUser() current: AuthUser): Promise<UserEntity> {
    const user = await this.users.findById(current.id);
    if (!user) {
      throw new UnauthorizedException();
    }
    return toUserEntity(user);
  }
}
