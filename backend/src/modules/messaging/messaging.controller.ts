import {
  Controller, Get, Post, Patch, Param, Body, Query, UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { MessagingService } from './messaging.service';
import { StartConversationDto, SendMessageDto, QueryMessagesDto } from './dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@ApiTags('Messaging')
@Controller('conversations')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class MessagingController {
  constructor(private readonly messagingService: MessagingService) {}

  @Get()
  @ApiOperation({ summary: 'List all conversations for the authenticated student' })
  getMyConversations(@CurrentUser('id') userId: string) {
    return this.messagingService.getMyConversations(userId);
  }

  @Post()
  @ApiOperation({ summary: 'Start or retrieve a 1-on-1 conversation with an exchange partner' })
  startConversation(
    @CurrentUser('id') userId: string,
    @Body() dto: StartConversationDto,
  ) {
    return this.messagingService.getOrCreateConversation(userId, dto.participantId);
  }

  @Get(':id/messages')
  @ApiOperation({ summary: 'Get paginated message history for a conversation' })
  getMessages(
    @CurrentUser('id') userId: string,
    @Param('id') conversationId: string,
    @Query() query: QueryMessagesDto,
  ) {
    return this.messagingService.getMessages(
      userId,
      conversationId,
      query.page ?? 1,
      query.limit ?? 50,
    );
  }

  @Post(':id/messages')
  @ApiOperation({ summary: 'Send a message via REST (persists in PostgreSQL)' })
  async sendMessage(
    @CurrentUser('id') userId: string,
    @Param('id') conversationId: string,
    @Body() dto: SendMessageDto,
  ) {
    const result = await this.messagingService.sendMessage(
      userId,
      conversationId,
      dto.content,
    );
    return result.message;
  }

  @Patch(':id/read')
  @ApiOperation({ summary: 'Mark a conversation as read' })
  markAsRead(
    @CurrentUser('id') userId: string,
    @Param('id') conversationId: string,
  ) {
    return this.messagingService.markAsRead(userId, conversationId);
  }
}

