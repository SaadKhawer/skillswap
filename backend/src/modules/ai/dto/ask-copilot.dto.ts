import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class AskCopilotDto {
  @ApiProperty({ example: 'Who can teach me React hooks this week and how should I prepare?' })
  @IsString()
  @IsNotEmpty({ message: 'Please enter a question for the AI Copilot' })
  @MaxLength(1000)
  message: string;
}
