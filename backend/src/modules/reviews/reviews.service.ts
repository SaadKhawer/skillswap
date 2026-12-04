import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Optional,
} from '@nestjs/common';
import { SessionStatus } from '@prisma/client';
import { PrismaService } from '../../common/prisma/prisma.service';
import { EmailService } from '../../common/email/email.service';
import { NotificationsService } from '../notifications/notifications.service';
import { CreditsService } from '../credits/credits.service';
import { CreateReviewDto, ReportReviewDto } from './dto';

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

const REVIEW_INCLUDE = {
  author: { select: PUBLIC_USER_SELECT },
  target: { select: PUBLIC_USER_SELECT },
  session: {
    select: {
      id: true,
      scheduledAt: true,
      endedAt: true,
      exchangeRequestId: true,
      skill: { include: { category: true } },
    },
  },
};

@Injectable()
export class ReviewsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
    private readonly emailService: EmailService,
    @Optional() private readonly creditsService?: CreditsService,
  ) {}

  async getRatingStats(targetId: string) {
    const agg = await this.prisma.review.aggregate({
      where: { targetId },
      _avg: { rating: true },
      _count: { rating: true },
    });

    return {
      averageRating: agg._avg.rating ? Number(agg._avg.rating.toFixed(2)) : 0,
      totalReviews: agg._count.rating,
    };
  }

  async create(authorId: string, dto: CreateReviewDto) {
    const { review, target, authorName, skillName } = await this.prisma.executeInTransaction(async (tx) => {
      const session = await tx.session.findUnique({
        where: { id: dto.sessionId },
        include: {
          skill: true,
          teacher: { include: { profile: true } },
          learner: { include: { profile: true } },
        },
      });

      if (!session) {
        throw new NotFoundException('Session not found');
      }

      if (session.teacherId !== authorId && session.learnerId !== authorId) {
        throw new ForbiddenException('You can only review sessions you participated in');
      }

      if (session.status !== SessionStatus.COMPLETED) {
        throw new BadRequestException(
          'Reviews can only be submitted after a session is marked completed',
        );
      }

      const targetId =
        authorId === session.teacherId ? session.learnerId : session.teacherId;

      // Prevent duplicate review for this session
      const existingSessionReview = await tx.review.findUnique({
        where: {
          authorId_sessionId: { authorId, sessionId: session.id },
        },
      });

      if (existingSessionReview) {
        throw new ConflictException('You have already reviewed this completed session');
      }

      // Prevent duplicate review for the same eligible exchange
      if (session.exchangeRequestId) {
        const existingExchangeReview = await tx.review.findFirst({
          where: {
            authorId,
            session: {
              exchangeRequestId: session.exchangeRequestId,
            },
          },
        });

        if (existingExchangeReview) {
          throw new ConflictException(
            'You have already submitted a review for this skill exchange',
          );
        }
      }

      const createdReview = await tx.review.create({
        data: {
          authorId,
          targetId,
          sessionId: session.id,
          rating: dto.rating,
          comment: dto.comment?.trim() || null,
        },
        include: REVIEW_INCLUDE,
      });

      const author = authorId === session.teacherId ? session.teacher : session.learner;
      const targetUser = authorId === session.teacherId ? session.learner : session.teacher;
      const authorDisplay = author.profile
        ? `${author.profile.firstName} ${author.profile.lastName}`.trim()
        : 'A student';

      const notif = await tx.notification.create({
        data: {
          userId: targetId,
          type: 'NEW_REVIEW',
          title: 'New Review Received',
          content: `${authorDisplay} left you a ${dto.rating}-star review for ${session.skill.name}.`,
          referenceId: createdReview.id,
          referenceType: 'REVIEW',
        },
      });

      this.notificationsService.emitExisting(targetId, notif);
      return {
        review: createdReview,
        target: targetUser,
        authorName: authorDisplay,
        skillName: session.skill.name,
      };
    });

    const targetName = target.profile
      ? `${target.profile.firstName} ${target.profile.lastName}`.trim()
      : 'Student';

    await this.emailService.sendNewReview({
      userId: target.id,
      toEmail: target.email,
      toName: targetName,
      authorName,
      skillName,
      rating: dto.rating,
      comment: dto.comment?.trim() || null,
    });

    await this.creditsService?.evaluateAndAwardBadges(target.id);

    return review;
  }

  async getMyReviews(userId: string) {
    const [received, given, ratingStats, completedSessions] = await Promise.all([
      this.prisma.review.findMany({
        where: { targetId: userId },
        include: REVIEW_INCLUDE,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.review.findMany({
        where: { authorId: userId },
        include: REVIEW_INCLUDE,
        orderBy: { createdAt: 'desc' },
      }),
      this.getRatingStats(userId),
      this.prisma.session.findMany({
        where: {
          OR: [{ teacherId: userId }, { learnerId: userId }],
          status: SessionStatus.COMPLETED,
          reviews: {
            none: { authorId: userId },
          },
        },
        include: {
          skill: { include: { category: true } },
          teacher: { select: PUBLIC_USER_SELECT },
          learner: { select: PUBLIC_USER_SELECT },
        },
        orderBy: { endedAt: 'desc' },
      }),
    ]);

    // Filter out sessions whose exchangeRequest already has a review by this user
    const reviewedExchangeIds = new Set(
      given
        .map((r) => r.session?.exchangeRequestId)
        .filter((id): id is string => Boolean(id)),
    );

    const eligibleSessions = completedSessions.filter(
      (s) => !s.exchangeRequestId || !reviewedExchangeIds.has(s.exchangeRequestId),
    );

    return {
      ratingStats,
      received,
      given,
      eligibleSessions,
    };
  }

  async getUserReviews(targetId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: targetId, status: 'ACTIVE' },
      select: { id: true },
    });

    if (!user) {
      throw new NotFoundException('Student not found');
    }

    const [reviews, ratingStats] = await Promise.all([
      this.prisma.review.findMany({
        where: { targetId },
        include: REVIEW_INCLUDE,
        orderBy: { createdAt: 'desc' },
      }),
      this.getRatingStats(targetId),
    ]);

    return {
      ratingStats,
      reviews,
    };
  }

  async reportReview(filerId: string, reviewId: string, dto: ReportReviewDto) {
    const review = await this.prisma.review.findUnique({
      where: { id: reviewId },
    });

    if (!review) {
      throw new NotFoundException('Review not found');
    }

    if (review.authorId === filerId) {
      throw new BadRequestException('You cannot report your own review');
    }

    const existing = await this.prisma.report.findFirst({
      where: {
        filerId,
        reviewId,
        status: { in: ['OPEN', 'UNDER_REVIEW'] },
      },
    });

    if (existing) {
      throw new ConflictException('You have already reported this review');
    }

    return this.prisma.report.create({
      data: {
        filerId,
        targetId: review.authorId,
        reviewId,
        contextType: 'REVIEW',
        reason: dto.reason,
        description: dto.description.trim(),
      },
    });
  }
}

