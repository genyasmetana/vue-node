import { Transform, Type } from 'class-transformer';
import { IsDate, IsOptional, IsString, Length, MaxLength } from 'class-validator';
import { trim } from '../../common/transforms.js';

export class CreateCardDto {
  @Transform(trim)
  @IsString()
  @Length(1, 200)
  title: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(5000)
  description?: string | null;

  @IsOptional()
  @Type(() => Date)
  @IsDate({ message: 'dueAt must be a valid date' })
  dueAt?: Date | null;
}
