import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Optional,
} from '@nestjs/common';
import { ExchangeRequestStatus, Prisma, SessionMode, SessionStatus } from '@prisma/client';
import { unlink } from 'fs/promises';
import { basename, join } from 'path';
import { v4 as uuid } from 'uuid';
import { PrismaService } from '../../common/prisma/prisma.service';
import { EmailService } from '../../common/email/email.service';
import { NotificationsService } from '../notifications/notifications.service';
import { CreditsService } from '../credits/credits.service';
import {
  AddSessionResourceLinkDto,
  CreateSessionDto,
  QuerySessionsDto,
  RescheduleSessionDto,
  UpdateSessionNotesDto,
} from './dto';

const PUBLIC_USER_SELECT = {
  id: true,
  role: true,
  profile: {
    select: {
      id: true,
      firstName: true,
      lastName: true,
      avatar: true,
      university: true,
      department: true,
      weeklyAvailability: true,
    },
  },
};

const SESSION_INCLUDE = {
  skill: { include: { category: true } },
  teacher: { select: PUBLIC_USER_SELECT },
  learner: { select: PUBLIC_USER_SELECT },
  exchangeRequest: {
    select: {
      id: true,
      status: true,
      offeredSkillId: true,
      requestedSkillId: true,
    },
  },
  reviews: {
    include: {
      author: { select: PUBLIC_USER_SELECT },
      target: { select: PUBLIC_USER_SELECT },
    },
  },
  studyGuide: true,
  resources: {
    orderBy: { createdAt: 'desc' as const },
    include: {
      uploader: { select: PUBLIC_USER_SELECT },
    },
  },
};

@Injectable()
export class SessionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
    private readonly emailService: EmailService,
    @Optional() private readonly creditsService?: CreditsService,
  ) {}

  private buildJitsiRoomSlug(): string {
    return `skillswap-${uuid().replace(/-/g, '').slice(0, 12)}`;
  }

  private resolveMeetingFields(
    mode: SessionMode,
    customLink?: string | null,
    existingRoom?: string | null,
  ): { meetingLink: string | null; meetingRoom: string | null } {
    if (mode !== SessionMode.ONLINE) {
      return { meetingLink: null, meetingRoom: null };
    }

    const trimmed = customLink?.trim();
    if (trimmed) {
      try {
        const url = new URL(trimmed);
        if (url.hostname === 'meet.jit.si' || url.hostname.endsWith('.jit.si')) {
          const slug = url.pathname.replace(/^\/+/, '').split('/')[0] || null;
          return { meetingLink: trimmed, meetingRoom: slug };
        }
      } catch {
        // Not a Jitsi URL — preserve the custom link without room slug
      }
      return { meetingLink: trimmed, meetingRoom: null };
    }

    const room = existingRoom?.trim() || this.buildJitsiRoomSlug();
    return {
      meetingLink: `https://meet.jit.si/${room}`,
      meetingRoom: room,
    };
  }

  private formatUserName(user: { profile?: { firstName: string; lastName: string } | null }): string {
    if (!user?.profile) return 'Student';
    return `${user.profile.firstName} ${user.profile.lastName}`.trim() || 'Student';
  }

  /**
   * Prevent double-booking either participant during an overlapping active session.
   */
  private async assertNoTimeConflict(
    tx: Prisma.TransactionClient,
    params: {
      teacherId: string;
      learnerId: string;
      scheduledAt: Date;
      durationMinutes: number;
      excludeSessionId?: string;
    },
  ) {
    if (!tx.session?.findMany) return;

    const newStart = params.scheduledAt.getTime();
    const newEnd = newStart + Math.max(params.durationMinutes || 60, 15) * 60 * 1000;

    const nearby = await tx.session.findMany({
      where: {
        id: params.excludeSessionId ? { not: params.excludeSessionId } : undefined,
        status: { in: [SessionStatus.SCHEDULED, SessionStatus.IN_PROGRESS] },
        OR: [
          { teacherId: { in: [params.teacherId, params.learnerId] } },
          { learnerId: { in: [params.teacherId, params.learnerId] } },
        ],
      },
      select: { id: true, scheduledAt: true, duration: true },
    });

    for (const s of nearby) {
      const start = new Date(s.scheduledAt).getTime();
      const end = start + Math.max(s.duration ?? 60, 15) * 60 * 1000;
      if (newStart < end && newEnd > start) {
        throw new BadRequestException(
          'Time conflict: one of the participants already has another session scheduled during this time.',
        );
      }
    }
  }

  async create(userId: string, dto: CreateSessionDto) {
    const scheduledDate = new Date(dto.scheduledAt);
    if (isNaN(scheduledDate.getTime()) || scheduledDate <= new Date()) {
      throw new BadRequestException('Scheduled date and time must be in the future');
    }

    if (dto.mode === SessionMode.IN_PERSON && !dto.location?.trim()) {
      throw new BadRequestException('Location is required for in-person sessions');
    }

    return this.prisma.executeInTransaction(async (tx) => {
      const exchange = await tx.exchangeRequest.findUnique({
        where: { id: dto.exchangeRequestId },
        include: {
          sender: { include: { profile: true } },
          receiver: { include: { profile: true } },
          offeredSkill: true,
          requestedSkill: true,
        },
      });

      if (!exchange) {
        throw new NotFoundException('Exchange request not found');
      }

      if (exchange.senderId !== userId && exchange.receiverId !== userId) {
        throw new ForbiddenException('You are not a participant of this exchange');
      }

      if (exchange.status !== ExchangeRequestStatus.ACCEPTED) {
        throw new BadRequestException(
          'Sessions can only be scheduled for accepted skill exchanges',
        );
      }

      // Derive teacher and learner cleanly from the accepted exchange skills
      let teacherId: string;
      let learnerId: string;
      if (dto.skillId === exchange.offeredSkillId) {
        teacherId = exchange.senderId;
        learnerId = exchange.receiverId;
      } else if (dto.skillId === exchange.requestedSkillId) {
        teacherId = exchange.receiverId;
        learnerId = exchange.senderId;
      } else {
        throw new BadRequestException(
          'Selected skill does not belong to this accepted exchange',
        );
      }

      const { meetingLink, meetingRoom } = this.resolveMeetingFields(dto.mode, dto.meetingLink);

      await this.assertNoTimeConflict(tx, {
        teacherId,
        learnerId,
        scheduledAt: scheduledDate,
        durationMinutes: dto.duration ?? 60,
      });

      const session = await tx.session.create({
        data: {
          exchangeRequestId: exchange.id,
          skillId: dto.skillId,
          teacherId,
          learnerId,
          scheduledAt: scheduledDate,
          duration: dto.duration,
          mode: dto.mode,
          location: dto.location?.trim() || (dto.mode === SessionMode.ONLINE ? 'Online (Jitsi Meet)' : null),
          meetingLink,
          meetingRoom,
          notes: dto.notes?.trim() || null,
          status: SessionStatus.SCHEDULED,
        },
        include: SESSION_INCLUDE,
      });

      await tx.user.update({
        where: { id: userId },
        data: { lastActiveAt: new Date() },
      });

      const partnerId = userId === teacherId ? learnerId : teacherId;
      const actor = userId === exchange.senderId ? exchange.sender : exchange.receiver;
      const partner = userId === exchange.senderId ? exchange.receiver : exchange.sender;
      const actorName = this.formatUserName(actor);

      const notif = await tx.notification.create({
        data: {
          userId: partnerId,
          type: 'SESSION_SCHEDULED',
          title: 'New Session Scheduled',
          content: `${actorName} scheduled a ${session.skill.name} session for ${scheduledDate.toLocaleString()}.`,
          referenceId: session.id,
          referenceType: 'SESSION',
        },
      });

      this.notificationsService.emitExisting(partnerId, notif);
      return { session, partner, actorName };
    }).then(async ({ session, partner, actorName }) => {
      await this.emailService.sendSessionScheduled({
        userId: partner.id,
        toEmail: partner.email,
        toName: this.formatUserName(partner),
        schedulerName: actorName,
        skillName: session.skill.name,
        scheduledAt: scheduledDate,
        duration: dto.duration ?? 60,
        mode: dto.mode,
        meetingLink: session.meetingLink,
        location: session.location,
        sessionId: session.id,
      });
      return session;
    });
  }

  async findAll(userId: string, query: QuerySessionsDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 12;
    const skip = (page - 1) * limit;

    let viewFilter: Prisma.SessionWhereInput = {};
    let orderBy: Prisma.SessionOrderByWithRelationInput = { scheduledAt: 'desc' };

    if (query.view === 'upcoming') {
      viewFilter = { status: { in: [SessionStatus.SCHEDULED, SessionStatus.IN_PROGRESS] } };
      orderBy = { scheduledAt: 'asc' };
    } else if (query.view === 'completed') {
      viewFilter = { status: SessionStatus.COMPLETED };
      orderBy = { endedAt: 'desc' };
    } else if (query.view === 'cancelled') {
      viewFilter = { status: SessionStatus.CANCELLED };
      orderBy = { updatedAt: 'desc' };
    }

    const where: Prisma.SessionWhereInput = {
      OR: [{ teacherId: userId }, { learnerId: userId }],
      ...viewFilter,
      ...(query.status ? { status: query.status } : {}),
    };

    const [data, total] = await Promise.all([
      this.prisma.session.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: SESSION_INCLUDE,
      }),
      this.prisma.session.count({ where }),
    ]);

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    };
  }

  async findOne(userId: string, id: string) {
    const session = await this.prisma.session.findUnique({
      where: { id },
      include: SESSION_INCLUDE,
    });

    if (!session) {
      throw new NotFoundException('Session not found');
    }

    if (session.teacherId !== userId && session.learnerId !== userId) {
      throw new ForbiddenException('You do not have permission to view this session');
    }

    return session;
  }

  async generateMeetingRoom(userId: string, id: string) {
    const existing = await this.prisma.session.findUnique({
      where: { id },
      include: SESSION_INCLUDE,
    });

    if (!existing) {
      throw new NotFoundException('Session not found');
    }

    if (existing.teacherId !== userId && existing.learnerId !== userId) {
      throw new ForbiddenException('You do not have permission to update this session');
    }

    if (existing.mode !== SessionMode.ONLINE) {
      throw new BadRequestException('Video rooms can only be created for online sessions');
    }

    if (existing.meetingLink) {
      return existing;
    }

    const { meetingLink, meetingRoom } = this.resolveMeetingFields(SessionMode.ONLINE, null, existing.meetingRoom);

    return this.prisma.session.update({
      where: { id },
      data: {
        meetingLink,
        meetingRoom,
        location: existing.location || 'Online (Jitsi Meet)',
      },
      include: SESSION_INCLUDE,
    });
  }

  async reschedule(userId: string, id: string, dto: RescheduleSessionDto) {
    const scheduledDate = new Date(dto.scheduledAt);
    if (isNaN(scheduledDate.getTime()) || scheduledDate <= new Date()) {
      throw new BadRequestException('New scheduled date and time must be in the future');
    }

    const { updated, partner, actorName } = await this.prisma.executeInTransaction(async (tx) => {
      const existing = await tx.session.findUnique({
        where: { id },
        include: {
          skill: true,
          teacher: { include: { profile: true } },
          learner: { include: { profile: true } },
        },
      });

      if (!existing) {
        throw new NotFoundException('Session not found');
      }

      if (existing.teacherId !== userId && existing.learnerId !== userId) {
        throw new ForbiddenException('You do not have permission to reschedule this session');
      }

      if (existing.status !== SessionStatus.SCHEDULED) {
        throw new BadRequestException(
          `Cannot reschedule a session with status "${existing.status}"`,
        );
      }

      const nextMode = dto.mode ?? existing.mode;
      const nextDuration = dto.duration ?? existing.duration ?? 60;

      await this.assertNoTimeConflict(tx, {
        teacherId: existing.teacherId,
        learnerId: existing.learnerId,
        scheduledAt: scheduledDate,
        durationMinutes: nextDuration,
        excludeSessionId: existing.id,
      });
      const nextLocation =
        dto.location !== undefined ? dto.location.trim() : existing.location;

      if (nextMode === SessionMode.IN_PERSON && !nextLocation) {
        throw new BadRequestException('Location is required for in-person sessions');
      }

      let meetingFields: { meetingLink: string | null; meetingRoom: string | null } | null = null;
      if (nextMode === SessionMode.IN_PERSON) {
        meetingFields = { meetingLink: null, meetingRoom: null };
      } else if (dto.meetingLink !== undefined) {
        meetingFields = this.resolveMeetingFields(nextMode, dto.meetingLink, existing.meetingRoom);
      } else if (!existing.meetingLink) {
        meetingFields = this.resolveMeetingFields(nextMode, null, existing.meetingRoom);
      }

      const updatedSession = await tx.session.update({
        where: { id },
        data: {
          scheduledAt: scheduledDate,
          ...(dto.duration !== undefined ? { duration: dto.duration } : {}),
          ...(dto.mode !== undefined ? { mode: dto.mode } : {}),
          ...(dto.location !== undefined
            ? { location: dto.location.trim() || (nextMode === SessionMode.ONLINE ? 'Online (Jitsi Meet)' : null) }
            : {}),
          ...(meetingFields ? meetingFields : {}),
          ...(dto.notes !== undefined ? { notes: dto.notes.trim() || null } : {}),
        },
        include: SESSION_INCLUDE,
      });

      const partnerId = userId === existing.teacherId ? existing.learnerId : existing.teacherId;
      const actor = userId === existing.teacherId ? existing.teacher : existing.learner;
      const targetUser = userId === existing.teacherId ? existing.learner : existing.teacher;
      const actorDisplay = this.formatUserName(actor);

      const notif = await tx.notification.create({
        data: {
          userId: partnerId,
          type: 'SESSION_REMINDER',
          title: 'Session Rescheduled',
          content: `${actorDisplay} rescheduled your ${existing.skill.name} session to ${scheduledDate.toLocaleString()}.`,
          referenceId: existing.id,
          referenceType: 'SESSION',
        },
      });

      this.notificationsService.emitExisting(partnerId, notif);
      return { updated: updatedSession, partner: targetUser, actorName: actorDisplay };
    });

    await this.emailService.sendSessionRescheduled({
      userId: partner.id,
      toEmail: partner.email,
      toName: this.formatUserName(partner),
      schedulerName: actorName,
      skillName: updated.skill.name,
      scheduledAt: scheduledDate,
      duration: updated.duration ?? 60,
      mode: updated.mode,
      meetingLink: updated.meetingLink,
      location: updated.location,
      sessionId: updated.id,
    });

    return updated;
  }

  async complete(userId: string, id: string) {
    const { updated, partner, actorName, skillName } = await this.prisma.executeInTransaction(async (tx) => {
      const existing = await tx.session.findUnique({
        where: { id },
        include: {
          skill: true,
          teacher: { include: { profile: true } },
          learner: { include: { profile: true } },
        },
      });

      if (!existing) {
        throw new NotFoundException('Session not found');
      }

      if (existing.teacherId !== userId && existing.learnerId !== userId) {
        throw new ForbiddenException('You do not have permission to complete this session');
      }

      if (
        existing.status !== SessionStatus.SCHEDULED &&
        existing.status !== SessionStatus.IN_PROGRESS
      ) {
        throw new BadRequestException(
          `Cannot mark a session with status "${existing.status}" as completed`,
        );
      }

      const updatedSession = await tx.session.update({
        where: { id },
        data: {
          status: SessionStatus.COMPLETED,
          endedAt: new Date(),
        },
        include: SESSION_INCLUDE,
      });

      await tx.user.updateMany({
        where: { id: { in: [existing.teacherId, existing.learnerId] } },
        data: { lastActiveAt: new Date() },
      });

      if (this.creditsService) {
        await this.creditsService.recordSessionCompletionCredits(tx, {
          sessionId: existing.id,
          teacherId: existing.teacherId,
          learnerId: existing.learnerId,
          skillName: existing.skill.name,
        });
        await Promise.all([
          this.creditsService.evaluateAndAwardBadges(existing.teacherId, tx),
          this.creditsService.evaluateAndAwardBadges(existing.learnerId, tx),
        ]);
      }

      const partnerId = userId === existing.teacherId ? existing.learnerId : existing.teacherId;
      const actor = userId === existing.teacherId ? existing.teacher : existing.learner;
      const targetUser = userId === existing.teacherId ? existing.learner : existing.teacher;
      const actorDisplay = this.formatUserName(actor);

      const notif = await tx.notification.create({
        data: {
          userId: partnerId,
          type: 'SESSION_COMPLETED',
          title: 'Session Completed',
          content: `${actorDisplay} marked your ${existing.skill.name} session as completed. You can now leave a review!`,
          referenceId: existing.id,
          referenceType: 'SESSION',
        },
      });

      this.notificationsService.emitExisting(partnerId, notif);
      return {
        updated: updatedSession,
        partner: targetUser,
        actorName: actorDisplay,
        skillName: existing.skill.name,
      };
    });

    await this.emailService.sendSessionCompleted({
      userId: partner.id,
      toEmail: partner.email,
      toName: this.formatUserName(partner),
      actorName,
      skillName,
      sessionId: updated.id,
    });

    return updated;
  }

  async cancel(userId: string, id: string) {
    const { updated, partner, actorName, skillName, scheduledAt } =
      await this.prisma.executeInTransaction(async (tx) => {
        const existing = await tx.session.findUnique({
          where: { id },
          include: {
            skill: true,
            teacher: { include: { profile: true } },
            learner: { include: { profile: true } },
          },
        });

        if (!existing) {
          throw new NotFoundException('Session not found');
        }

        if (existing.teacherId !== userId && existing.learnerId !== userId) {
          throw new ForbiddenException('You do not have permission to cancel this session');
        }

        if (existing.status !== SessionStatus.SCHEDULED) {
          throw new BadRequestException(
            `Cannot cancel a session with status "${existing.status}"`,
          );
        }

        const updatedSession = await tx.session.update({
          where: { id },
          data: { status: SessionStatus.CANCELLED },
          include: SESSION_INCLUDE,
        });

        const partnerId = userId === existing.teacherId ? existing.learnerId : existing.teacherId;
        const actor = userId === existing.teacherId ? existing.teacher : existing.learner;
        const targetUser = userId === existing.teacherId ? existing.learner : existing.teacher;
        const actorDisplay = this.formatUserName(actor);

        const notif = await tx.notification.create({
          data: {
            userId: partnerId,
            type: 'SESSION_CANCELLED',
            title: 'Session Cancelled',
            content: `${actorDisplay} cancelled the ${existing.skill.name} session scheduled for ${existing.scheduledAt.toLocaleString()}.`,
            referenceId: existing.id,
            referenceType: 'SESSION',
          },
        });

        this.notificationsService.emitExisting(partnerId, notif);
        return {
          updated: updatedSession,
          partner: targetUser,
          actorName: actorDisplay,
          skillName: existing.skill.name,
          scheduledAt: existing.scheduledAt,
        };
      });

    await this.emailService.sendSessionCancelled({
      userId: partner.id,
      toEmail: partner.email,
      toName: this.formatUserName(partner),
      cancellerName: actorName,
      skillName,
      scheduledAt,
    });

    return updated;
  }

  async updateCollaborativeNotes(
    userId: string,
    id: string,
    dto: UpdateSessionNotesDto,
  ) {
    const existing = await this.prisma.session.findUnique({
      where: { id },
      select: { id: true, teacherId: true, learnerId: true, notesLanguage: true },
    });

    if (!existing) {
      throw new NotFoundException('Session not found');
    }

    if (existing.teacherId !== userId && existing.learnerId !== userId) {
      throw new ForbiddenException('You do not have permission to edit session notes');
    }

    return this.prisma.session.update({
      where: { id },
      data: {
        collaborativeNotes: dto.collaborativeNotes,
        notesLanguage: dto.notesLanguage ?? existing.notesLanguage,
        notesUpdatedAt: new Date(),
      },
      select: {
        id: true,
        collaborativeNotes: true,
        notesLanguage: true,
        notesUpdatedAt: true,
      },
    });
  }

  private async assertSessionParticipant(userId: string, id: string) {
    const session = await this.prisma.session.findUnique({
      where: { id },
      include: SESSION_INCLUDE,
    });
    if (!session) {
      throw new NotFoundException('Session not found');
    }
    if (session.teacherId !== userId && session.learnerId !== userId) {
      throw new ForbiddenException('You do not have permission to access this session');
    }
    return session;
  }

  async updateWhiteboard(
    userId: string,
    id: string,
    strokes: Array<Record<string, any>>,
  ) {
    await this.assertSessionParticipant(userId, id);
    return this.prisma.session.update({
      where: { id },
      data: { whiteboardData: strokes.slice(0, 2000) as any },
      select: { id: true, whiteboardData: true },
    });
  }

  async addResourceLink(userId: string, id: string, dto: AddSessionResourceLinkDto) {
    await this.assertSessionParticipant(userId, id);
    return this.prisma.sessionResource.create({
      data: {
        sessionId: id,
        uploaderId: userId,
        title: dto.title.trim(),
        type: 'LINK',
        url: dto.url.trim(),
      },
      include: { uploader: { select: PUBLIC_USER_SELECT } },
    });
  }

  async addResourceFile(
    userId: string,
    id: string,
    title: string,
    file: Express.Multer.File,
  ) {
    await this.assertSessionParticipant(userId, id);
    const cleanTitle = title?.trim() || file.originalname;
    return this.prisma.sessionResource.create({
      data: {
        sessionId: id,
        uploaderId: userId,
        title: cleanTitle.slice(0, 120),
        type: 'FILE',
        url: `/uploads/resources/${file.filename}`,
        fileName: file.originalname,
        fileSize: file.size,
      },
      include: { uploader: { select: PUBLIC_USER_SELECT } },
    });
  }

  async deleteResource(userId: string, sessionId: string, resourceId: string) {
    await this.assertSessionParticipant(userId, sessionId);
    const resource = await this.prisma.sessionResource.findUnique({
      where: { id: resourceId },
    });
    if (!resource || resource.sessionId !== sessionId) {
      throw new NotFoundException('Session resource not found');
    }

    if (resource.type === 'FILE' && resource.url.startsWith('/uploads/resources/')) {
      const filename = basename(resource.url);
      if (filename) {
        const fullPath = join(process.cwd(), 'uploads', 'resources', filename);
        await unlink(fullPath).catch(() => undefined);
      }
    }

    await this.prisma.sessionResource.delete({ where: { id: resourceId } });
    return { deleted: true, id: resourceId };
  }

  async buildCalendarIcs(userId: string, id: string): Promise<string> {
    const session = await this.assertSessionParticipant(userId, id);
    const start = new Date(session.scheduledAt);
    const end = new Date(start.getTime() + (session.duration ?? 60) * 60 * 1000);

    const toIcsDate = (d: Date) =>
      d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
    const escapeIcs = (text: string) =>
      text.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');

    const teacherName = this.formatUserName(session.teacher);
    const learnerName = this.formatUserName(session.learner);
    const summary = `SkillSwap: ${session.skill?.name || 'Skill Session'}`;
    const location =
      session.mode === SessionMode.ONLINE
        ? session.meetingLink || 'Online (Jitsi Meet)'
        : session.location || 'In-Person';
    const description = [
      `Skill: ${session.skill?.name || 'Peer Learning'}`,
      `Teacher: ${teacherName}`,
      `Learner: ${learnerName}`,
      session.meetingLink ? `Join Link: ${session.meetingLink}` : '',
      session.notes ? `Notes: ${session.notes}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    return [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//SkillSwap//Peer Skill Exchange//EN',
      'CALSCALE:GREGORIAN',
      'BEGIN:VEVENT',
      `UID:skillswap-session-${session.id}@skillswap.local`,
      `DTSTAMP:${toIcsDate(new Date())}`,
      `DTSTART:${toIcsDate(start)}`,
      `DTEND:${toIcsDate(end)}`,
      `SUMMARY:${escapeIcs(summary)}`,
      `DESCRIPTION:${escapeIcs(description)}`,
      `LOCATION:${escapeIcs(location)}`,
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
  }
}

