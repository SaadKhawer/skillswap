import { IsOptional, IsIn, IsInt, Min, Max, IsString, IsEnum, MaxLength } from 'class-validator';
import { ApiPropertyOptional, ApiProperty } from '@nestjs/swagger';
import { ExchangeRequestStatus, ReportStatus, UserRole, UserStatus } from '@prisma/client';

export class AdminRangeQueryDto {
  @ApiPropertyOptional({ enum: ['7d', '30d', '90d'], default: '30d' })
  @IsOptional()
  @IsIn(['7d', '30d', '90d'])
  range?: '7d' | '30d' | '90d' = '30d';
}

export class AdminPaginationDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  search?: string;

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

export class AdminStudentsQueryDto extends AdminPaginationDto {
  @ApiPropertyOptional({ enum: UserStatus })
  @IsOptional()
  @IsEnum(UserStatus)
  status?: UserStatus;

  @ApiPropertyOptional({ enum: UserRole })
  @IsOptional()
  @IsEnum(UserRole)
  role?: UserRole;

  @ApiPropertyOptional({ enum: ['newest', 'oldest', 'name'], default: 'newest' })
  @IsOptional()
  @IsIn(['newest', 'oldest', 'name'])
  sortBy?: 'newest' | 'oldest' | 'name' = 'newest';
}

export class AdminExchangesQueryDto extends AdminPaginationDto {
  @ApiPropertyOptional({ enum: ExchangeRequestStatus })
  @IsOptional()
  @IsEnum(ExchangeRequestStatus)
  status?: ExchangeRequestStatus;
}

export class AdminReportsQueryDto extends AdminPaginationDto {
  @ApiPropertyOptional({ enum: ['all', 'pending', 'resolved'], default: 'all' })
  @IsOptional()
  @IsIn(['all', 'pending', 'resolved'])
  filter?: 'all' | 'pending' | 'resolved' = 'all';

  @ApiPropertyOptional({ enum: ReportStatus })
  @IsOptional()
  @IsEnum(ReportStatus)
  status?: ReportStatus;
}

export class ResolveReportDto {
  @ApiProperty({ enum: ['RESOLVED', 'DISMISSED'] })
  @IsIn(['RESOLVED', 'DISMISSED'])
  status: 'RESOLVED' | 'DISMISSED';

  @ApiPropertyOptional({ example: 'Warned user and removed offending content.' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  resolution?: string;
}

export class AdminActionReasonDto {
  @ApiPropertyOptional({ example: 'Repeated violation of community guidelines.' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string;
}

export class AdminActivityQueryDto extends AdminPaginationDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  action?: string;
}

export class AdminExportQueryDto {
  @ApiProperty({ enum: ['students', 'exchanges', 'reports', 'categories'] })
  @IsIn(['students', 'exchanges', 'reports', 'categories'])
  resource: 'students' | 'exchanges' | 'reports' | 'categories';
}

