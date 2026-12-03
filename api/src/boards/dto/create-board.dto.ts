import { Transform } from 'class-transformer';
import { IsString, Length } from 'class-validator';
import { trim } from '../../common/transforms.js';

export class CreateBoardDto {
  @Transform(trim)
  @IsString()
  @Length(1, 100)
  title: string;
}
