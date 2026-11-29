import { IsOptional, IsIn, IsEnum, IsInt, Min, Max } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { SessionStatus } from '@prisma/client';

export class QuerySessionsDto {
  @ApiPropertyOptional({ enum: ['all', 'upcoming', 'completed', 'cancelled'], default: 'all' })
  @IsOptional()
  @IsIn(['all', 'upcoming', 'completed', 'cancelled'])
  view?: 'all' | 'upcoming' | 'completed' | 'cancelled' = 'all';

  @ApiPropertyOptional({ enum: SessionStatus })
  @IsOptional()
  @IsEnum(SessionStatus)
  status?: SessionStatus;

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

