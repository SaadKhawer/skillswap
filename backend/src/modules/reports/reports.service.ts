import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { CreateReportDto } from './dto/create-report.dto';

@Injectable()
export class ReportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async create(filerId: string, dto: CreateReportDto) {
    if (filerId === dto.targetId) {
      throw new BadRequestException('You cannot report yourself');
    }

    const target = await this.prisma.user.findUnique({
      where: { id: dto.targetId },
      include: { profile: true },
    });

    if (!target) {
      throw new NotFoundException('Reported user not found');
    }

    const duplicate = await this.prisma.report.findFirst({
      where: {
        filerId,
        targetId: dto.targetId,
        contextType: dto.contextType ?? 'PROFILE',
        ...(dto.reviewId ? { reviewId: dto.reviewId } : {}),
        status: { in: ['OPEN', 'UNDER_REVIEW'] },
      },
    });

    if (duplicate) {
      throw new ConflictException('You already have an open report for this item');
    }

    const report = await this.prisma.report.create({
      data: {
        filerId,
        targetId: dto.targetId,
        reason: dto.reason,
        contextType: dto.contextType ?? 'PROFILE',
        description: dto.description.trim(),
        reviewId: dto.reviewId,
        conversationId: dto.conversationId,
        messageId: dto.messageId,
      },
    });

    // Notify active admins so real admin notifications update immediately
    const admins = await this.prisma.user.findMany({
      where: { role: 'ADMIN', status: 'ACTIVE' },
      select: { id: true },
    });

    const targetName = target.profile
      ? `${target.profile.firstName} ${target.profile.lastName}`.trim()
      : 'a user';

    for (const admin of admins) {
      await this.notificationsService.createAndEmit({
        userId: admin.id,
        type: 'REPORT_UPDATE',
        title: 'New User Report Filed',
        content: `A ${dto.contextType ?? 'PROFILE'} report (${dto.reason}) was filed against ${targetName}.`,
        referenceId: report.id,
        referenceType: 'REPORT',
      });
    }

    return report;
  }
}

