import { IsNumber, IsPositive, IsUUID } from 'class-validator';

export class MoveCardDto {
  @IsUUID()
  columnId: string;

  @IsNumber({ allowNaN: false, allowInfinity: false })
  @IsPositive()
  position: number;
}
