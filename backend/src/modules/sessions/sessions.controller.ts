import {
  BadRequestException, Body, Controller, Delete, Get, Header, MaxFileSizeValidator,
  Param, ParseFilePipe, Patch, Post, Query, UploadedFile, UseGuards, UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiConsumes } from '@nestjs/swagger';
import { mkdirSync } from 'fs';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { v4 as uuid } from 'uuid';
import { SessionsService } from './sessions.service';
import {
  AddSessionResourceLinkDto,
  CreateSessionDto,
  QuerySessionsDto,
  RescheduleSessionDto,
  UpdateSessionNotesDto,
  UpdateWhiteboardDto,
} from './dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

const RESOURCE_UPLOAD_DIR = join(process.cwd(), 'uploads', 'resources');
const ALLOWED_RESOURCE_EXT = /\.(pdf|png|jpg|jpeg|webp|txt|md|zip|json|csv|doc|docx|ppt|pptx)$/i;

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

  @Patch(':id/whiteboard')
  @ApiOperation({ summary: 'Save collaborative whiteboard strokes for a session' })
  updateWhiteboard(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body() dto: UpdateWhiteboardDto,
  ) {
    return this.sessionsService.updateWhiteboard(userId, id, dto.strokes);
  }

  @Get(':id/calendar.ics')
  @Header('Content-Type', 'text/calendar; charset=utf-8')
  @Header('Content-Disposition', 'attachment; filename="skillswap-session.ics"')
  @ApiOperation({ summary: 'Download .ics calendar invite for a session' })
  downloadCalendarIcs(@CurrentUser('id') userId: string, @Param('id') id: string) {
    return this.sessionsService.buildCalendarIcs(userId, id);
  }

  @Post(':id/resources/link')
  @ApiOperation({ summary: 'Attach a study link to a session vault' })
  addResourceLink(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body() dto: AddSessionResourceLinkDto,
  ) {
    return this.sessionsService.addResourceLink(userId, id, dto);
  }

  @Post(':id/resources/file')
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload a study file (PDF, slides, image, code archive) to session vault' })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: (_req, _file, cb) => {
          mkdirSync(RESOURCE_UPLOAD_DIR, { recursive: true });
          cb(null, RESOURCE_UPLOAD_DIR);
        },
        filename: (_req, file, cb) => {
          cb(null, `${uuid()}${extname(file.originalname)}`);
        },
      }),
      limits: { fileSize: 10 * 1024 * 1024 },
      fileFilter: (_req, file, cb) => {
        if (!ALLOWED_RESOURCE_EXT.test(file.originalname)) {
          return cb(
            new BadRequestException('Allowed formats: PDF, images, TXT, MD, ZIP, CSV, DOC, PPT'),
            false,
          );
        }
        cb(null, true);
      },
    }),
  )
  addResourceFile(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body('title') title: string,
    @UploadedFile(
      new ParseFilePipe({
        validators: [new MaxFileSizeValidator({ maxSize: 10 * 1024 * 1024 })],
      }),
    )
    file: Express.Multer.File,
  ) {
    return this.sessionsService.addResourceFile(userId, id, title, file);
  }

  @Delete(':id/resources/:resourceId')
  @ApiOperation({ summary: 'Remove a resource from session vault' })
  deleteResource(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Param('resourceId') resourceId: string,
  ) {
    return this.sessionsService.deleteResource(userId, id, resourceId);
  }
}

