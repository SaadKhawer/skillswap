import {
  IsDateString, IsInt, Min, Max, IsEnum, IsOptional, IsString, MaxLength, IsUrl, ValidateIf,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { SessionMode } from '@prisma/client';

export class RescheduleSessionDto {
  @ApiProperty({ example: '2026-12-03T16:00:00.000Z' })
  @IsDateString({}, { message: 'Please provide a valid date and time' })
  scheduledAt: string;

  @ApiPropertyOptional({ example: 60 })
  @IsOptional()
  @IsInt()
  @Min(15)
  @Max(480)
  duration?: number;

  @ApiPropertyOptional({ enum: SessionMode })
  @IsOptional()
  @IsEnum(SessionMode)
  mode?: SessionMode;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(200)
  location?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @ValidateIf((o) => o.meetingLink !== undefined && o.meetingLink !== '')
  @IsUrl({ require_protocol: true }, { message: 'Meeting link must be a valid URL starting with http:// or https://' })
  @MaxLength(500)
  meetingLink?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}

