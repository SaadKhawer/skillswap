import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { NotificationType } from '@prisma/client';
import { PrismaService } from '../../common/prisma/prisma.service';
import { QueryNotificationsDto } from './dto';

export interface CreateNotificationInput {
  userId: string;
  type: NotificationType;
  title: string;
  content: string;
  referenceId?: string;
  referenceType?: string;
}

type NotificationEmitter = (userId: string, notification: any) => void;

@Injectable()
export class NotificationsService {
  private emitter: NotificationEmitter | null = null;

  constructor(private readonly prisma: PrismaService) {}

  registerEmitter(emitter: NotificationEmitter) {
    this.emitter = emitter;
  }

  async createAndEmit(input: CreateNotificationInput) {
    const notification = await this.prisma.notification.create({
      data: {
        userId: input.userId,
        type: input.type,
        title: input.title,
        content: input.content,
        referenceId: input.referenceId,
        referenceType: input.referenceType,
      },
    });

    if (this.emitter) {
      this.emitter(input.userId, notification);
    }

    return notification;
  }

  emitExisting(userId: string, notification: any) {
    if (this.emitter) {
      this.emitter(userId, notification);
    }
  }

  async findAll(userId: string, query: QueryNotificationsDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where = {
      userId,
      ...(query.unreadOnly ? { read: false } : {}),
      ...(query.type ? { type: query.type } : {}),
    };

    const [data, total, unreadCount] = await Promise.all([
      this.prisma.notification.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.notification.count({ where }),
      this.prisma.notification.count({ where: { userId, read: false } }),
    ]);

    return {
      data,
      total,
      unreadCount,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    };
  }

  async markRead(userId: string, id: string) {
    const notification = await this.prisma.notification.findUnique({ where: { id } });

    if (!notification) {
      throw new NotFoundException('Notification not found');
    }

    if (notification.userId !== userId) {
      throw new ForbiddenException('You do not have permission to update this notification');
    }

    return this.prisma.notification.update({
      where: { id },
      data: { read: true },
    });
  }

  async markAllRead(userId: string) {
    const result = await this.prisma.notification.updateMany({
      where: { userId, read: false },
      data: { read: true },
    });

    return { updatedCount: result.count };
  }
}

