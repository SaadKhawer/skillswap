import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { ExchangeRequestStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../../common/prisma/prisma.service';
import { EmailService } from '../../common/email/email.service';
import { NotificationsService } from '../notifications/notifications.service';
import { CreateExchangeRequestDto, QueryExchangeRequestsDto } from './dto';

const PUBLIC_USER_SELECT = {
  id: true,
  role: true,
  status: true,
  profile: {
    select: {
      id: true,
      firstName: true,
      lastName: true,
      avatar: true,
      university: true,
      department: true,
      semester: true,
      location: true,
      weeklyAvailability: true,
    },
  },
};

const REQUEST_INCLUDE = {
  sender: { select: PUBLIC_USER_SELECT },
  receiver: { select: PUBLIC_USER_SELECT },
  offeredSkill: { include: { category: true } },
  requestedSkill: { include: { category: true } },
  _count: { select: { sessions: true } },
};

@Injectable()
export class ExchangeRequestsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
    private readonly emailService: EmailService,
  ) {}

  private formatUserName(user?: { profile?: { firstName: string; lastName: string } | null }): string {
    if (!user?.profile) return 'Student';
    return `${user.profile.firstName} ${user.profile.lastName}`.trim() || 'Student';
  }

  async create(senderId: string, dto: CreateExchangeRequestDto) {
    if (senderId === dto.receiverId) {
      throw new BadRequestException('You cannot send an exchange request to yourself');
    }

    return this.prisma.executeInTransaction(async (tx) => {
      const [sender, receiver] = await Promise.all([
        tx.user.findUnique({
          where: { id: senderId },
          include: { profile: true },
        }),
        tx.user.findUnique({
          where: { id: dto.receiverId },
          include: { profile: true },
        }),
      ]);

      if (!sender || sender.status !== 'ACTIVE') {
        throw new ForbiddenException('Your account is not active');
      }

      if (!receiver || receiver.status !== 'ACTIVE') {
        throw new NotFoundException('Recipient student not found or inactive');
      }

      // Validate that sender actually offers offeredSkillId
      const senderTeaches = await tx.userSkill.findUnique({
        where: {
          userId_skillId: {
            userId: senderId,
            skillId: dto.offeredSkillId,
          },
        },
        include: { skill: true },
      });

      if (!senderTeaches) {
        throw new BadRequestException(
          'You must add the offered skill to your teaching skills before offering it in an exchange',
        );
      }

      // Validate that receiver actually offers requestedSkillId
      const receiverTeaches = await tx.userSkill.findUnique({
        where: {
          userId_skillId: {
            userId: dto.receiverId,
            skillId: dto.requestedSkillId,
          },
        },
        include: { skill: true },
      });

      if (!receiverTeaches) {
        throw new BadRequestException(
          'The selected student does not currently offer the requested skill',
        );
      }

      // Prevent duplicate active (PENDING or ACCEPTED) requests between the same pair & skills
      const duplicate = await tx.exchangeRequest.findFirst({
        where: {
          senderId,
          receiverId: dto.receiverId,
          offeredSkillId: dto.offeredSkillId,
          requestedSkillId: dto.requestedSkillId,
          status: { in: [ExchangeRequestStatus.PENDING, ExchangeRequestStatus.ACCEPTED] },
        },
      });

      if (duplicate) {
        throw new ConflictException(
          `You already have an active (${duplicate.status.toLowerCase()}) exchange request for these skills with this student`,
        );
      }

      const request = await tx.exchangeRequest.create({
        data: {
          senderId,
          receiverId: dto.receiverId,
          offeredSkillId: dto.offeredSkillId,
          requestedSkillId: dto.requestedSkillId,
          message: dto.message?.trim() || null,
          status: ExchangeRequestStatus.PENDING,
        },
        include: REQUEST_INCLUDE,
      });

      await tx.user.update({
        where: { id: senderId },
        data: { lastActiveAt: new Date() },
      });

      const senderName = this.formatUserName(sender);

      const notif = await tx.notification.create({
        data: {
          userId: dto.receiverId,
          type: 'EXCHANGE_REQUEST',
          title: 'New Skill Exchange Request',
          content: `${senderName} offered to teach ${senderTeaches.skill.name} in exchange for ${receiverTeaches.skill.name}.`,
          referenceId: request.id,
          referenceType: 'EXCHANGE_REQUEST',
        },
      });

      this.notificationsService.emitExisting(dto.receiverId, notif);
      return {
        request,
        receiver,
        senderName,
        offeredSkill: senderTeaches.skill.name,
        requestedSkill: receiverTeaches.skill.name,
      };
    }).then(async ({ request, receiver, senderName, offeredSkill, requestedSkill }) => {
      await this.emailService.sendExchangeRequest({
        userId: receiver.id,
        toEmail: receiver.email,
        toName: this.formatUserName(receiver),
        senderName,
        offeredSkill,
        requestedSkill,
        requestId: request.id,
      });
      return request;
    });
  }

  async findAll(userId: string, query: QueryExchangeRequestsDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 12;
    const skip = (page - 1) * limit;

    let boxFilter: Prisma.ExchangeRequestWhereInput;
    if (query.box === 'sent') {
      boxFilter = { senderId: userId };
    } else if (query.box === 'received') {
      boxFilter = { receiverId: userId };
    } else if (query.box === 'history') {
      boxFilter = {
        OR: [{ senderId: userId }, { receiverId: userId }],
        status: {
          in: [
            ExchangeRequestStatus.COMPLETED,
            ExchangeRequestStatus.REJECTED,
            ExchangeRequestStatus.DECLINED,
            ExchangeRequestStatus.CANCELLED,
            ExchangeRequestStatus.EXPIRED,
          ],
        },
      };
    } else {
      boxFilter = {
        OR: [{ senderId: userId }, { receiverId: userId }],
      };
    }

    const where: Prisma.ExchangeRequestWhereInput = {
      ...boxFilter,
      ...(query.status ? { status: query.status } : {}),
    };

    const [data, total] = await Promise.all([
      this.prisma.exchangeRequest.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: REQUEST_INCLUDE,
      }),
      this.prisma.exchangeRequest.count({ where }),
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
    const request = await this.prisma.exchangeRequest.findUnique({
      where: { id },
      include: {
        ...REQUEST_INCLUDE,
        sessions: {
          include: {
            skill: true,
            teacher: { select: PUBLIC_USER_SELECT },
            learner: { select: PUBLIC_USER_SELECT },
          },
          orderBy: { scheduledAt: 'desc' },
        },
      },
    });

    if (!request) {
      throw new NotFoundException('Exchange request not found');
    }

    if (request.senderId !== userId && request.receiverId !== userId) {
      throw new ForbiddenException('You do not have permission to view this exchange request');
    }

    return request;
  }

  async accept(userId: string, id: string) {
    const { updated, request, receiverName } = await this.prisma.executeInTransaction(async (tx) => {
      const req = await tx.exchangeRequest.findUnique({
        where: { id },
        include: {
          sender: { include: { profile: true } },
          receiver: { include: { profile: true } },
          offeredSkill: true,
          requestedSkill: true,
        },
      });

      if (!req) {
        throw new NotFoundException('Exchange request not found');
      }

      if (req.receiverId !== userId) {
        throw new ForbiddenException('Only the recipient can accept an exchange request');
      }

      if (req.status !== ExchangeRequestStatus.PENDING) {
        throw new BadRequestException(
          `Cannot accept a request with status "${req.status}"`,
        );
      }

      const updatedReq = await tx.exchangeRequest.update({
        where: { id },
        data: {
          status: ExchangeRequestStatus.ACCEPTED,
          respondedAt: new Date(),
        },
        include: REQUEST_INCLUDE,
      });

      const acceptorName = this.formatUserName(req.receiver);

      const notif = await tx.notification.create({
        data: {
          userId: req.senderId,
          type: 'EXCHANGE_ACCEPTED',
          title: 'Exchange Request Accepted',
          content: `${acceptorName} accepted your skill exchange request (${req.offeredSkill.name} ↔ ${req.requestedSkill.name}).`,
          referenceId: req.id,
          referenceType: 'EXCHANGE_REQUEST',
        },
      });

      this.notificationsService.emitExisting(req.senderId, notif);
      return { updated: updatedReq, request: req, receiverName: acceptorName };
    });

    await this.emailService.sendExchangeAccepted({
      userId: request.senderId,
      toEmail: request.sender.email,
      toName: this.formatUserName(request.sender),
      acceptorName: receiverName,
      offeredSkill: request.offeredSkill.name,
      requestedSkill: request.requestedSkill.name,
      requestId: request.id,
    });

    return updated;
  }

  async reject(userId: string, id: string) {
    const { updated, request, receiverName } = await this.prisma.executeInTransaction(async (tx) => {
      const req = await tx.exchangeRequest.findUnique({
        where: { id },
        include: {
          sender: { include: { profile: true } },
          receiver: { include: { profile: true } },
          offeredSkill: true,
          requestedSkill: true,
        },
      });

      if (!req) {
        throw new NotFoundException('Exchange request not found');
      }

      if (req.receiverId !== userId) {
        throw new ForbiddenException('Only the recipient can reject an exchange request');
      }

      if (req.status !== ExchangeRequestStatus.PENDING) {
        throw new BadRequestException(
          `Cannot reject a request with status "${req.status}"`,
        );
      }

      const updatedReq = await tx.exchangeRequest.update({
        where: { id },
        data: {
          status: ExchangeRequestStatus.REJECTED,
          respondedAt: new Date(),
        },
        include: REQUEST_INCLUDE,
      });

      const rejectorName = this.formatUserName(req.receiver);

      const notif = await tx.notification.create({
        data: {
          userId: req.senderId,
          type: 'EXCHANGE_DECLINED',
          title: 'Exchange Request Rejected',
          content: `${rejectorName} declined your skill exchange request (${req.offeredSkill.name} ↔ ${req.requestedSkill.name}).`,
          referenceId: req.id,
          referenceType: 'EXCHANGE_REQUEST',
        },
      });

      this.notificationsService.emitExisting(req.senderId, notif);
      return { updated: updatedReq, request: req, receiverName: rejectorName };
    });

    await this.emailService.sendExchangeRejected({
      userId: request.senderId,
      toEmail: request.sender.email,
      toName: this.formatUserName(request.sender),
      rejectorName: receiverName,
      offeredSkill: request.offeredSkill.name,
      requestedSkill: request.requestedSkill.name,
    });

    return updated;
  }

  async cancel(userId: string, id: string) {
    return this.prisma.executeInTransaction(async (tx) => {
      const request = await tx.exchangeRequest.findUnique({
        where: { id },
      });

      if (!request) {
        throw new NotFoundException('Exchange request not found');
      }

      if (request.senderId !== userId && request.receiverId !== userId) {
        throw new ForbiddenException('You do not have permission to cancel this request');
      }

      if (request.status === ExchangeRequestStatus.PENDING) {
        if (request.senderId !== userId) {
          throw new ForbiddenException('Only the sender can cancel a pending request');
        }
      } else if (request.status !== ExchangeRequestStatus.ACCEPTED) {
        throw new BadRequestException(
          `Cannot cancel a request with status "${request.status}"`,
        );
      }

      return tx.exchangeRequest.update({
        where: { id },
        data: { status: ExchangeRequestStatus.CANCELLED },
        include: REQUEST_INCLUDE,
      });
    });
  }

  async complete(userId: string, id: string) {
    return this.prisma.executeInTransaction(async (tx) => {
      const request = await tx.exchangeRequest.findUnique({
        where: { id },
      });

      if (!request) {
        throw new NotFoundException('Exchange request not found');
      }

      if (request.senderId !== userId && request.receiverId !== userId) {
        throw new ForbiddenException('You do not have permission to complete this exchange');
      }

      if (request.status !== ExchangeRequestStatus.ACCEPTED) {
        throw new BadRequestException(
          'Only accepted exchanges can be marked as completed',
        );
      }

      return tx.exchangeRequest.update({
        where: { id },
        data: {
          status: ExchangeRequestStatus.COMPLETED,
          completedAt: new Date(),
        },
        include: REQUEST_INCLUDE,
      });
    });
  }
}

