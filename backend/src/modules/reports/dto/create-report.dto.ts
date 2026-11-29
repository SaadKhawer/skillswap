import { IsUUID, IsEnum, IsString, MinLength, MaxLength, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ReportContextType, ReportReason } from '@prisma/client';

export class CreateReportDto {
  @ApiProperty({ description: 'ID of the user being reported' })
  @IsUUID()
  targetId: string;

  @ApiProperty({ enum: ReportReason })
  @IsEnum(ReportReason)
  reason: ReportReason;

  @ApiPropertyOptional({ enum: ReportContextType, default: ReportContextType.PROFILE })
  @IsOptional()
  @IsEnum(ReportContextType)
  contextType?: ReportContextType = ReportContextType.PROFILE;

  @ApiProperty({ example: 'User sent unsolicited spam links in chat.' })
  @IsString()
  @MinLength(5, { message: 'Please provide details (at least 5 characters)' })
  @MaxLength(1000)
  description: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  reviewId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  conversationId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  messageId?: string;
}

