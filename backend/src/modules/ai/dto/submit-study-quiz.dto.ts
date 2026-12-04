import { ArrayMinSize, IsArray, IsInt, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class SubmitStudyQuizDto {
  @ApiProperty({ type: [Number], description: 'Selected answer option indices (0-based)' })
  @IsArray()
  @ArrayMinSize(1)
  @IsInt({ each: true })
  @Min(0, { each: true })
  answers: number[];
}
