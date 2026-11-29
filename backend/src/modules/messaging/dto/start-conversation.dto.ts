import { IsUUID } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class StartConversationDto {
  @ApiProperty({ description: 'ID of the exchange partner to chat with' })
  @IsUUID()
  participantId: string;
}

