import { Body, Controller, Delete, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger';
import type { AuthUser } from '../auth/auth.types.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { CardEntity } from './card.entity.js';
import { CardsService } from './cards.service.js';
import { CreateCardDto } from './dto/create-card.dto.js';
import { MoveCardDto } from './dto/move-card.dto.js';
import { UpdateCardDto } from './dto/update-card.dto.js';

@ApiTags('cards')
@ApiCookieAuth()
@Controller()
export class CardsController {
  constructor(private readonly cards: CardsService) {}

  @Post('columns/:columnId/cards')
  create(
    @CurrentUser() user: AuthUser,
    @Param('columnId', ParseUUIDPipe) columnId: string,
    @Body() dto: CreateCardDto,
  ): Promise<CardEntity> {
    return this.cards.create(user.id, columnId, dto);
  }

  @Patch('cards/:id')
  update(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCardDto,
  ): Promise<CardEntity> {
    return this.cards.update(user.id, id, dto);
  }

  @Patch('cards/:id/move')
  move(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: MoveCardDto,
  ): Promise<CardEntity[]> {
    return this.cards.move(user.id, id, dto);
  }

  @Delete('cards/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.cards.remove(user.id, id);
  }
}
