import { IsArray } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateWhiteboardDto {
  @ApiProperty({ type: [Object], description: 'Array of whiteboard drawing strokes' })
  @IsArray()
  strokes: Array<Record<string, any>>;
}
