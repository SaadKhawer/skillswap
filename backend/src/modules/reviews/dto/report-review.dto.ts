import { IsEnum, IsString, MinLength, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { ReportReason } from '@prisma/client';

export class ReportReviewDto {
  @ApiProperty({ enum: ReportReason, example: ReportReason.INAPPROPRIATE_REVIEW })
  @IsEnum(ReportReason)
  reason: ReportReason;

  @ApiProperty({ example: 'Contains offensive or false statements unrelated to the session.' })
  @IsString()
  @MinLength(5, { message: 'Please provide a brief description (at least 5 characters)' })
  @MaxLength(1000)
  description: string;
}

