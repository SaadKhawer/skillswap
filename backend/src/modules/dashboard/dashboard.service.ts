import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { ExchangeRequestStatus, SessionStatus } from '@prisma/client';
import { PrismaService } from '../../common/prisma/prisma.service';
import { MatchingService } from '../matching/matching.service';
import { DashboardAnalyticsQueryDto, NotificationsQueryDto } from './dto';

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

const PROFILE_COMPLETION_FIELDS: { key: string; label: string }[] = [
  { key: 'firstName', label: 'First Name' },
  { key: 'lastName', label: 'Last Name' },
  { key: 'avatar', label: 'Profile Picture' },
  { key: 'bio', label: 'Bio' },
  { key: 'university', label: 'University' },
  { key: 'department', label: 'Department' },
  { key: 'semester', label: 'Semester' },
  { key: 'location', label: 'Location' },
];

@Injectable()
export class DashboardService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly matchingService: MatchingService,
  ) {}

  async getSummary(userId: string) {
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const sixtyDaysAgo = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);

    const [
      profile,
      totalSkillsOffered,
      activeExchanges,
      pendingIncoming,
      pendingOutgoing,
      completedSessions,
      completedLast30d,
      completedPrev30d,
      learningGoals,
      recentRequests,
      upcomingSessions,
      recentNotifications,
      unreadNotificationsCount,
      recommendations,
    ] = await Promise.all([
      this.prisma.profile.findUnique({ where: { userId } }),
      this.prisma.userSkill.count({ where: { userId } }),
      this.prisma.exchangeRequest.count({
        where: {
          OR: [{ senderId: userId }, { receiverId: userId }],
          status: ExchangeRequestStatus.ACCEPTED,
        },
      }),
      this.prisma.exchangeRequest.count({
        where: {
          receiverId: userId,
          status: ExchangeRequestStatus.PENDING,
        },
      }),
      this.prisma.exchangeRequest.count({
        where: {
          senderId: userId,
          status: ExchangeRequestStatus.PENDING,
        },
      }),
      this.prisma.session.count({
        where: {
          OR: [{ teacherId: userId }, { learnerId: userId }],
          status: SessionStatus.COMPLETED,
        },
      }),
      this.prisma.session.count({
        where: {
          OR: [{ teacherId: userId }, { learnerId: userId }],
          status: SessionStatus.COMPLETED,
          endedAt: { gte: thirtyDaysAgo },
        },
      }),
      this.prisma.session.count({
        where: {
          OR: [{ teacherId: userId }, { learnerId: userId }],
          status: SessionStatus.COMPLETED,
          endedAt: { gte: sixtyDaysAgo, lt: thirtyDaysAgo },
        },
      }),
      this.prisma.learningGoal.findMany({
        where: { userId },
        include: {
          skill: { include: { category: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.exchangeRequest.findMany({
        where: {
          OR: [{ senderId: userId }, { receiverId: userId }],
        },
        include: {
          sender: { select: PUBLIC_USER_SELECT },
          receiver: { select: PUBLIC_USER_SELECT },
          offeredSkill: { include: { category: true } },
          requestedSkill: { include: { category: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 6,
      }),
      this.prisma.session.findMany({
        where: {
          OR: [{ teacherId: userId }, { learnerId: userId }],
          status: { in: [SessionStatus.SCHEDULED, SessionStatus.IN_PROGRESS] },
          scheduledAt: { gte: now },
        },
        include: {
          skill: { include: { category: true } },
          teacher: { select: PUBLIC_USER_SELECT },
          learner: { select: PUBLIC_USER_SELECT },
        },
        orderBy: { scheduledAt: 'asc' },
        take: 5,
      }),
      this.prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 8,
      }),
      this.prisma.notification.count({
        where: { userId, read: false },
      }),
      this.matchingService.getRecommendations(userId, { page: 1, limit: 4 }),
    ]);

    // Enrich learning goals with real session counts per skill
    const goalSkillIds = learningGoals.map((g) => g.skillId);
    let sessionCountsBySkill = new Map<string, { completed: number; scheduled: number }>();

    if (goalSkillIds.length > 0) {
      const learnerSessions = await this.prisma.session.findMany({
        where: {
          learnerId: userId,
          skillId: { in: goalSkillIds },
          status: {
            in: [SessionStatus.COMPLETED, SessionStatus.SCHEDULED, SessionStatus.IN_PROGRESS],
          },
        },
        select: { skillId: true, status: true },
      });

      for (const s of learnerSessions) {
        const entry = sessionCountsBySkill.get(s.skillId) ?? { completed: 0, scheduled: 0 };
        if (s.status === SessionStatus.COMPLETED) entry.completed += 1;
        else entry.scheduled += 1;
        sessionCountsBySkill.set(s.skillId, entry);
      }
    }

    const learningGoalsWithProgress = learningGoals.map((goal) => {
      const counts = sessionCountsBySkill.get(goal.skillId) ?? { completed: 0, scheduled: 0 };
      return {
        ...goal,
        completedSessionsCount: counts.completed,
        scheduledSessionsCount: counts.scheduled,
      };
    });

    // Dynamic profile completion
    const missingFields = PROFILE_COMPLETION_FIELDS.filter((f) => {
      if (!profile) return true;
      const val = (profile as Record<string, any>)[f.key];
      return val === null || val === undefined || val === '';
    });
    const completedFields = PROFILE_COMPLETION_FIELDS.length - missingFields.length;
    const profileCompletion = {
      percentage: Math.round((completedFields / PROFILE_COMPLETION_FIELDS.length) * 100),
      completedFields,
      totalFields: PROFILE_COMPLETION_FIELDS.length,
      missingFields,
    };

    return {
      overview: {
        totalSkillsOffered,
        activeExchanges,
        pendingRequests: {
          total: pendingIncoming + pendingOutgoing,
          incoming: pendingIncoming,
          outgoing: pendingOutgoing,
        },
        completedSessions,
        completedSessionsLast30d: completedLast30d,
        completedSessionsPrev30d: completedPrev30d,
        totalLearningGoals: learningGoals.length,
      },
      profileCompletion,
      learningGoals: learningGoalsWithProgress,
      recentRequests,
      upcomingSessions,
      notifications: {
        items: recentNotifications,
        unreadCount: unreadNotificationsCount,
      },
      smartMatches: {
        items: recommendations.data,
        hasUserSetup: recommendations.hasUserSetup,
      },
    };
  }

  async getAnalytics(userId: string, query: DashboardAnalyticsQueryDto) {
    const days = query.range === '7d' ? 7 : query.range === '90d' ? 90 : 30;
    const now = new Date();
    const startDate = new Date(now);
    startDate.setUTCHours(0, 0, 0, 0);
    startDate.setUTCDate(startDate.getUTCDate() - (days - 1));

    const [sessions, requests] = await Promise.all([
      this.prisma.session.findMany({
        where: {
          OR: [{ teacherId: userId }, { learnerId: userId }],
          createdAt: { gte: startDate },
        },
        select: {
          status: true,
          createdAt: true,
          endedAt: true,
          scheduledAt: true,
        },
      }),
      this.prisma.exchangeRequest.findMany({
        where: {
          OR: [{ senderId: userId }, { receiverId: userId }],
          createdAt: { gte: startDate },
        },
        select: {
          createdAt: true,
        },
      }),
    ]);

    // Build continuous day buckets
    const buckets = new Map<
      string,
      {
        date: string;
        label: string;
        sessionsCompleted: number;
        sessionsScheduled: number;
        exchangesCreated: number;
      }
    >();

    for (let i = 0; i < days; i++) {
      const d = new Date(startDate);
      d.setUTCDate(startDate.getUTCDate() + i);
      const iso = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
      buckets.set(iso, {
        date: iso,
        label,
        sessionsCompleted: 0,
        sessionsScheduled: 0,
        exchangesCreated: 0,
      });
    }

    for (const s of sessions) {
      if (s.status === SessionStatus.COMPLETED) {
        const key = (s.endedAt ?? s.createdAt).toISOString().slice(0, 10);
        const bucket = buckets.get(key);
        if (bucket) bucket.sessionsCompleted += 1;
      } else if (s.status === SessionStatus.SCHEDULED || s.status === SessionStatus.IN_PROGRESS) {
        const key = s.createdAt.toISOString().slice(0, 10);
        const bucket = buckets.get(key);
        if (bucket) bucket.sessionsScheduled += 1;
      }
    }

    for (const r of requests) {
      const key = r.createdAt.toISOString().slice(0, 10);
      const bucket = buckets.get(key);
      if (bucket) bucket.exchangesCreated += 1;
    }

    const series = Array.from(buckets.values());
    const totals = series.reduce(
      (acc, item) => ({
        sessionsCompleted: acc.sessionsCompleted + item.sessionsCompleted,
        sessionsScheduled: acc.sessionsScheduled + item.sessionsScheduled,
        exchangesCreated: acc.exchangesCreated + item.exchangesCreated,
      }),
      { sessionsCompleted: 0, sessionsScheduled: 0, exchangesCreated: 0 },
    );

    return {
      range: query.range ?? '30d',
      series,
      totals,
    };
  }

  async getNotifications(userId: string, query: NotificationsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const skip = (page - 1) * limit;

    const where = {
      userId,
      ...(query.unreadOnly ? { read: false } : {}),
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

  async markNotificationRead(userId: string, id: string) {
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

  async markAllNotificationsRead(userId: string) {
    const result = await this.prisma.notification.updateMany({
      where: { userId, read: false },
      data: { read: true },
    });

    return { updatedCount: result.count };
  }
}

