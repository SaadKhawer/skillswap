import {
  IsUUID, IsDateString, IsInt, Min, Max, IsEnum, IsOptional, IsString, MaxLength, IsUrl, ValidateIf,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { SessionMode } from '@prisma/client';

export class CreateSessionDto {
  @ApiProperty({ description: 'Accepted exchange request ID' })
  @IsUUID()
  exchangeRequestId: string;

  @ApiProperty({ description: 'Skill ID from the exchange (offeredSkillId or requestedSkillId)' })
  @IsUUID()
  skillId: string;

  @ApiProperty({ example: '2026-12-01T15:00:00.000Z' })
  @IsDateString({}, { message: 'Please provide a valid date and time' })
  scheduledAt: string;

  @ApiProperty({ example: 60, description: 'Duration in minutes (15-480)' })
  @IsInt()
  @Min(15, { message: 'Duration must be at least 15 minutes' })
  @Max(480, { message: 'Duration cannot exceed 480 minutes' })
  duration: number;

  @ApiProperty({ enum: SessionMode, example: SessionMode.ONLINE })
  @IsEnum(SessionMode)
  mode: SessionMode;

  @ApiPropertyOptional({ example: 'Engineering Library Room 204' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  location?: string;

  @ApiPropertyOptional({ example: 'https://meet.google.com/abc-defg-hij' })
  @IsOptional()
  @ValidateIf((o) => o.meetingLink !== undefined && o.meetingLink !== '')
  @IsUrl({ require_protocol: true }, { message: 'Meeting link must be a valid URL starting with http:// or https://' })
  @MaxLength(500)
  meetingLink?: string;

  @ApiPropertyOptional({ example: 'We will cover React hooks and state management.' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}

