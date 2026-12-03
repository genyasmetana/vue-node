import { IsNumber, IsPositive } from 'class-validator';

export class MoveColumnDto {
  @IsNumber({ allowNaN: false, allowInfinity: false })
  @IsPositive()
  position: number;
}
