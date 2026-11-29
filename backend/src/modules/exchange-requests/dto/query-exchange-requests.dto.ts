import { IsOptional, IsIn, IsEnum, IsInt, Min, Max } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { ExchangeRequestStatus } from '@prisma/client';

export class QueryExchangeRequestsDto {
  @ApiPropertyOptional({ enum: ['all', 'sent', 'received', 'history'], default: 'all' })
  @IsOptional()
  @IsIn(['all', 'sent', 'received', 'history'])
  box?: 'all' | 'sent' | 'received' | 'history' = 'all';

  @ApiPropertyOptional({ enum: ExchangeRequestStatus })
  @IsOptional()
  @IsEnum(ExchangeRequestStatus)
  status?: ExchangeRequestStatus;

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

