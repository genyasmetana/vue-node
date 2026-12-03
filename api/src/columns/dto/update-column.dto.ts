import { PartialType } from '@nestjs/swagger';
import { CreateColumnDto } from './create-column.dto.js';

export class UpdateColumnDto extends PartialType(CreateColumnDto) {}
