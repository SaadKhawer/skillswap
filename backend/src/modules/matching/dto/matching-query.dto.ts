import { IsOptional, IsInt, Min, Max, IsIn } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class MatchingQueryDto {
  @ApiPropertyOptional({ enum: ['all', 'reciprocal', 'one-way'], default: 'all' })
  @IsOptional()
  @IsIn(['all', 'reciprocal', 'one-way'])
  type?: 'all' | 'reciprocal' | 'one-way' = 'all';

  @ApiPropertyOptional({ default: 0, description: 'Minimum match score (0-100)' })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  minScore?: number = 0;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ default: 12 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number = 12;
}

