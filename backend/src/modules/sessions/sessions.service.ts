import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { ExchangeRequestStatus, Prisma, SessionMode, SessionStatus } from '@prisma/client';
import { PrismaService } from '../../common/prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { CreateSessionDto, QuerySessionsDto, RescheduleSessionDto } from './dto';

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
};

@Injectable()
export class SessionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
  ) {}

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

      const session = await tx.session.create({
        data: {
          exchangeRequestId: exchange.id,
          skillId: dto.skillId,
          teacherId,
          learnerId,
          scheduledAt: scheduledDate,
          duration: dto.duration,
          mode: dto.mode,
          location: dto.location?.trim() || (dto.mode === SessionMode.ONLINE ? 'Online' : null),
          meetingLink: dto.mode === SessionMode.ONLINE ? dto.meetingLink?.trim() || null : null,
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
      const actorName = actor.profile
        ? `${actor.profile.firstName} ${actor.profile.lastName}`.trim()
        : 'Your exchange partner';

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

  async reschedule(userId: string, id: string, dto: RescheduleSessionDto) {
    const scheduledDate = new Date(dto.scheduledAt);
    if (isNaN(scheduledDate.getTime()) || scheduledDate <= new Date()) {
      throw new BadRequestException('New scheduled date and time must be in the future');
    }

    return this.prisma.executeInTransaction(async (tx) => {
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
      const nextLocation =
        dto.location !== undefined ? dto.location.trim() : existing.location;

      if (nextMode === SessionMode.IN_PERSON && !nextLocation) {
        throw new BadRequestException('Location is required for in-person sessions');
      }

      const updated = await tx.session.update({
        where: { id },
        data: {
          scheduledAt: scheduledDate,
          ...(dto.duration !== undefined ? { duration: dto.duration } : {}),
          ...(dto.mode !== undefined ? { mode: dto.mode } : {}),
          ...(dto.location !== undefined ? { location: dto.location.trim() || null } : {}),
          ...(dto.meetingLink !== undefined
            ? { meetingLink: nextMode === SessionMode.ONLINE ? dto.meetingLink.trim() || null : null }
            : {}),
          ...(dto.notes !== undefined ? { notes: dto.notes.trim() || null } : {}),
        },
        include: SESSION_INCLUDE,
      });

      const partnerId = userId === existing.teacherId ? existing.learnerId : existing.teacherId;
      const actor = userId === existing.teacherId ? existing.teacher : existing.learner;
      const actorName = actor.profile
        ? `${actor.profile.firstName} ${actor.profile.lastName}`.trim()
        : 'Your exchange partner';

      const notif = await tx.notification.create({
        data: {
          userId: partnerId,
          type: 'SESSION_REMINDER',
          title: 'Session Rescheduled',
          content: `${actorName} rescheduled your ${existing.skill.name} session to ${scheduledDate.toLocaleString()}.`,
          referenceId: existing.id,
          referenceType: 'SESSION',
        },
      });

      this.notificationsService.emitExisting(partnerId, notif);
      return updated;
    });
  }

  async complete(userId: string, id: string) {
    return this.prisma.executeInTransaction(async (tx) => {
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

      const updated = await tx.session.update({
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

      const partnerId = userId === existing.teacherId ? existing.learnerId : existing.teacherId;
      const actor = userId === existing.teacherId ? existing.teacher : existing.learner;
      const actorName = actor.profile
        ? `${actor.profile.firstName} ${actor.profile.lastName}`.trim()
        : 'Your exchange partner';

      const notif = await tx.notification.create({
        data: {
          userId: partnerId,
          type: 'SESSION_COMPLETED',
          title: 'Session Completed',
          content: `${actorName} marked your ${existing.skill.name} session as completed. You can now leave a review!`,
          referenceId: existing.id,
          referenceType: 'SESSION',
        },
      });

      this.notificationsService.emitExisting(partnerId, notif);
      return updated;
    });
  }

  async cancel(userId: string, id: string) {
    return this.prisma.executeInTransaction(async (tx) => {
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

      const updated = await tx.session.update({
        where: { id },
        data: { status: SessionStatus.CANCELLED },
        include: SESSION_INCLUDE,
      });

      const partnerId = userId === existing.teacherId ? existing.learnerId : existing.teacherId;
      const actor = userId === existing.teacherId ? existing.teacher : existing.learner;
      const actorName = actor.profile
        ? `${actor.profile.firstName} ${actor.profile.lastName}`.trim()
        : 'Your exchange partner';

      const notif = await tx.notification.create({
        data: {
          userId: partnerId,
          type: 'SESSION_CANCELLED',
          title: 'Session Cancelled',
          content: `${actorName} cancelled the ${existing.skill.name} session scheduled for ${existing.scheduledAt.toLocaleString()}.`,
          referenceId: existing.id,
          referenceType: 'SESSION',
        },
      });

      this.notificationsService.emitExisting(partnerId, notif);
      return updated;
    });
  }
}

