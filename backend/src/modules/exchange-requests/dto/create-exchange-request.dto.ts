import { IsUUID, IsOptional, IsString, MaxLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateExchangeRequestDto {
  @ApiProperty({ description: 'ID of the student receiving the request' })
  @IsUUID()
  receiverId: string;

  @ApiProperty({ description: 'ID of the skill you offer to teach' })
  @IsUUID()
  offeredSkillId: string;

  @ApiProperty({ description: 'ID of the skill you want to learn from the receiver' })
  @IsUUID()
  requestedSkillId: string;

  @ApiPropertyOptional({ example: 'Hi! I would love to teach you React in exchange for UI/UX feedback.' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  message?: string;
}

