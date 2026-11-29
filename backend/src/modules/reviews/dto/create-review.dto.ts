import { IsUUID, IsInt, Min, Max, IsOptional, IsString, MaxLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateReviewDto {
  @ApiProperty({ description: 'Completed session ID' })
  @IsUUID()
  sessionId: string;

  @ApiProperty({ example: 5, minimum: 1, maximum: 5 })
  @IsInt()
  @Min(1, { message: 'Rating must be between 1 and 5' })
  @Max(5, { message: 'Rating must be between 1 and 5' })
  rating: number;

  @ApiPropertyOptional({ example: 'Clear explanations and very patient during hands-on debugging!' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  comment?: string;
}

