import {
  IsString, IsOptional, IsEnum, MaxLength, MinLength, IsUUID,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { SkillLevel } from '@prisma/client';

export class CreateLearningGoalDto {
  @ApiPropertyOptional({ description: 'Existing skill ID' })
  @IsOptional()
  @IsUUID()
  skillId?: string;

  @ApiPropertyOptional({ description: 'Category ID when specifying a skill by name' })
  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @ApiPropertyOptional({ example: 'UI/UX Design', description: 'Skill name when creating/matching under category' })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  skillName?: string;

  @ApiProperty({ enum: SkillLevel, example: SkillLevel.BEGINNER })
  @IsEnum(SkillLevel, { message: 'Desired level must be BEGINNER, INTERMEDIATE, ADVANCED, or EXPERT' })
  desiredLevel: SkillLevel;

  @ApiPropertyOptional({ example: 'Looking to build portfolio wireframes in Figma.' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;

  @ApiPropertyOptional({ example: 'Prefer 1-on-1 video sessions, 45-60 mins on weekends.' })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  preferences?: string;
}

