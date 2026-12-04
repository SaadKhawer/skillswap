import {
  Controller, Get, Post, Patch, Param, Body, Query, UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { SessionsService } from './sessions.service';
import {
  CreateSessionDto,
  QuerySessionsDto,
  RescheduleSessionDto,
  UpdateSessionNotesDto,
} from './dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@ApiTags('Sessions')
@Controller('sessions')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class SessionsController {
  constructor(private readonly sessionsService: SessionsService) {}

  @Post()
  @ApiOperation({ summary: 'Schedule a learning session for an accepted exchange' })
  create(@CurrentUser('id') userId: string, @Body() dto: CreateSessionDto) {
    return this.sessionsService.create(userId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List upcoming, completed, or cancelled sessions' })
  findAll(@CurrentUser('id') userId: string, @Query() query: QuerySessionsDto) {
    return this.sessionsService.findAll(userId, query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get detailed view of a session' })
  findOne(@CurrentUser('id') userId: string, @Param('id') id: string) {
    return this.sessionsService.findOne(userId, id);
  }

  @Post(':id/meeting-room')
  @ApiOperation({ summary: 'Generate or retrieve a Jitsi video room for an online session' })
  generateMeetingRoom(@CurrentUser('id') userId: string, @Param('id') id: string) {
    return this.sessionsService.generateMeetingRoom(userId, id);
  }

  @Patch(':id/reschedule')
  @ApiOperation({ summary: 'Reschedule a scheduled session' })
  reschedule(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body() dto: RescheduleSessionDto,
  ) {
    return this.sessionsService.reschedule(userId, id, dto);
  }

  @Patch(':id/complete')
  @ApiOperation({ summary: 'Mark a session as completed' })
  complete(@CurrentUser('id') userId: string, @Param('id') id: string) {
    return this.sessionsService.complete(userId, id);
  }

  @Patch(':id/cancel')
  @ApiOperation({ summary: 'Cancel a scheduled session' })
  cancel(@CurrentUser('id') userId: string, @Param('id') id: string) {
    return this.sessionsService.cancel(userId, id);
  }

  @Patch(':id/notes')
  @ApiOperation({ summary: 'Save collaborative live pad notes/code for a session' })
  updateNotes(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body() dto: UpdateSessionNotesDto,
  ) {
    return this.sessionsService.updateCollaborativeNotes(userId, id, dto);
  }
}

