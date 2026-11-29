import {
  IsString, IsOptional, IsEnum, IsInt, Min, Max, MaxLength, MinLength, IsUUID,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { SkillLevel } from '@prisma/client';

export class CreateUserSkillDto {
  @ApiPropertyOptional({ description: 'Existing skill ID' })
  @IsOptional()
  @IsUUID()
  skillId?: string;

  @ApiPropertyOptional({ description: 'Category ID when specifying a skill by name' })
  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @ApiPropertyOptional({ example: 'TypeScript', description: 'Skill name when creating/matching under category' })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  skillName?: string;

  @ApiProperty({ enum: SkillLevel, example: SkillLevel.INTERMEDIATE })
  @IsEnum(SkillLevel, { message: 'Level must be BEGINNER, INTERMEDIATE, ADVANCED, or EXPERT' })
  level: SkillLevel;

  @ApiPropertyOptional({ example: 'I can teach TypeScript fundamentals, generics, and NestJS patterns.' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiPropertyOptional({ example: 2 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(30)
  yearsOfExp?: number;

  @ApiPropertyOptional({ example: 'Weekdays after 5 PM EST, Saturdays 10 AM - 2 PM' })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  availability?: string;
}

