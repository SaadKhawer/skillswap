import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  Logger,
} from '@nestjs/common';
import { ExchangeRequestStatus, Prisma, ReportStatus, SessionStatus, UserRole, UserStatus } from '@prisma/client';
import { PrismaService } from '../../common/prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { MessagingGateway } from '../messaging/messaging.gateway';
import { CategoriesService } from '../categories/categories.service';
import { CreateCategoryDto, UpdateCategoryDto } from '../categories/dto';
import {
  AdminActionReasonDto,
  AdminActivityQueryDto,
  AdminExchangesQueryDto,
  AdminPaginationDto,
  AdminRangeQueryDto,
  AdminReportsQueryDto,
  AdminStudentsQueryDto,
  ResolveReportDto,
} from './dto';

const SAFE_USER_SELECT = {
  id: true,
  email: true,
  role: true,
  status: true,
  lastActiveAt: true,
  createdAt: true,
  updatedAt: true,
  profile: {
    select: {
      id: true,
      firstName: true,
      lastName: true,
      avatar: true,
      bio: true,
      university: true,
      department: true,
      semester: true,
      location: true,
    },
  },
};

@Injectable()
export class AdminService {
  private readonly logger = new Logger(AdminService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
    private readonly messagingGateway: MessagingGateway,
    private readonly categoriesService: CategoriesService,
  ) {}

  private getRangeStart(range: '7d' | '30d' | '90d' = '30d'): { days: number; startDate: Date } {
    const days = range === '7d' ? 7 : range === '90d' ? 90 : 30;
    const startDate = new Date();
    startDate.setUTCHours(0, 0, 0, 0);
    startDate.setUTCDate(startDate.getUTCDate() - (days - 1));
    return { days, startDate };
  }

  private async logAction(
    adminId: string,
    action: string,
    entityType: string,
    entityId?: string,
    details?: string,
    targetUserId?: string,
  ) {
    this.logger.log(`Admin ${adminId} performed ${action} on ${entityType}:${entityId ?? '-'}`);
    return this.prisma.adminAuditLog.create({
      data: {
        adminId,
        action,
        entityType,
        entityId,
        details,
        targetUserId,
      },
    });
  }

  /**
   * Active Users Criteria:
   * A user is counted as active when `status === ACTIVE` AND at least one of:
   *  1. `lastActiveAt` (login, token refresh, messaging, exchange, session) within the last 30 days
   *  2. Sent a message within the last 30 days
   *  3. Created or updated an exchange request within the last 30 days
   *  4. Participated in a completed session within the last 30 days
   */
  private async countActiveUsers(since: Date): Promise<number> {
    return this.prisma.user.count({
      where: {
        status: UserStatus.ACTIVE,
        OR: [
          { lastActiveAt: { gte: since } },
          { messages: { some: { createdAt: { gte: since } } } },
          { sentRequests: { some: { updatedAt: { gte: since } } } },
          { receivedRequests: { some: { updatedAt: { gte: since } } } },
          {
            sessionsAsTeacher: {
              some: { status: SessionStatus.COMPLETED, updatedAt: { gte: since } },
            },
          },
          {
            sessionsAsLearner: {
              some: { status: SessionStatus.COMPLETED, updatedAt: { gte: since } },
            },
          },
        ],
      },
    });
  }

  async getOverview(query: AdminRangeQueryDto) {
    const { days, startDate } = this.getRangeStart(query.range);
    const activeSince = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    const [
      totalUsers,
      activeUsers,
      blockedUsers,
      totalSkills,
      totalCategories,
      totalExchangeRequests,
      completedExchangesDirect,
      completedExchangesViaSessions,
      openReports,
      exchangesByStatusRaw,
      usersInPeriod,
      topSkillsRaw,
      topCategoriesRaw,
      pendingReports,
      recentAuditLogs,
      recentExchanges,
    ] = await Promise.all([
      this.prisma.user.count(),
      this.countActiveUsers(activeSince),
      this.prisma.user.count({ where: { status: { not: UserStatus.ACTIVE } } }),
      this.prisma.skill.count(),
      this.prisma.skillCategory.count(),
      this.prisma.exchangeRequest.count(),
      this.prisma.exchangeRequest.count({
        where: { status: ExchangeRequestStatus.COMPLETED },
      }),
      // Exchanges accepted that already have at least one completed session
      this.prisma.exchangeRequest.count({
        where: {
          status: ExchangeRequestStatus.ACCEPTED,
          sessions: { some: { status: SessionStatus.COMPLETED } },
        },
      }),
      this.prisma.report.count({
        where: { status: { in: [ReportStatus.OPEN, ReportStatus.UNDER_REVIEW] } },
      }),
      this.prisma.exchangeRequest.groupBy({
        by: ['status'],
        _count: { _all: true },
      }),
      this.prisma.user.findMany({
        where: { createdAt: { gte: startDate } },
        select: { createdAt: true },
        orderBy: { createdAt: 'asc' },
      }),
      this.prisma.skill.findMany({
        include: {
          category: { select: { name: true } },
          _count: {
            select: {
              learningGoals: true,
              userSkills: true,
              exchangeRequestsRequested: true,
            },
          },
        },
      }),
      this.prisma.skillCategory.findMany({
        include: {
          _count: { select: { skills: true } },
        },
        orderBy: { skills: { _count: 'desc' } },
        take: 6,
      }),
      this.prisma.report.findMany({
        where: { status: { in: [ReportStatus.OPEN, ReportStatus.UNDER_REVIEW] } },
        include: {
          filer: { select: SAFE_USER_SELECT },
          target: { select: SAFE_USER_SELECT },
        },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
      this.prisma.adminAuditLog.findMany({
        include: {
          admin: { select: SAFE_USER_SELECT },
          targetUser: { select: SAFE_USER_SELECT },
        },
        orderBy: { createdAt: 'desc' },
        take: 6,
      }),
      this.prisma.exchangeRequest.findMany({
        include: {
          sender: { select: SAFE_USER_SELECT },
          receiver: { select: SAFE_USER_SELECT },
          offeredSkill: { select: { name: true } },
          requestedSkill: { select: { name: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 6,
      }),
    ]);

    // Users growth daily buckets
    const baselineUsers = await this.prisma.user.count({
      where: { createdAt: { lt: startDate } },
    });

    const growthMap = new Map<string, { date: string; label: string; newUsers: number; totalUsers: number }>();
    for (let i = 0; i < days; i++) {
      const d = new Date(startDate);
      d.setUTCDate(startDate.getUTCDate() + i);
      const iso = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
      growthMap.set(iso, { date: iso, label, newUsers: 0, totalUsers: 0 });
    }
    for (const u of usersInPeriod) {
      const iso = u.createdAt.toISOString().slice(0, 10);
      const bucket = growthMap.get(iso);
      if (bucket) bucket.newUsers += 1;
    }
    let runningTotal = baselineUsers;
    const usersGrowth = Array.from(growthMap.values()).map((b) => {
      runningTotal += b.newUsers;
      return { ...b, totalUsers: runningTotal };
    });

    // Exchanges by status
    const exchangesByStatus = exchangesByStatusRaw.map((item) => ({
      status: item.status,
      count: item._count._all,
    }));

    // Top skills by demand (learningGoals + exchangeRequestsRequested)
    const topSkillsByDemand = topSkillsRaw
      .map((s) => ({
        id: s.id,
        name: s.name,
        category: s.category.name,
        demand: s._count.learningGoals + s._count.exchangeRequestsRequested,
        teachers: s._count.userSkills,
        learners: s._count.learningGoals,
      }))
      .filter((s) => s.demand > 0 || s.teachers > 0)
      .sort((a, b) => b.demand - a.demand || b.teachers - a.teachers)
      .slice(0, 6);

    const topCategories = topCategoriesRaw.map((c) => ({
      id: c.id,
      name: c.name,
      skillsCount: c._count.skills,
      percentage: totalSkills > 0 ? Math.round((c._count.skills / totalSkills) * 100) : 0,
    }));

    // Build combined recent platform activity feed
    const recentActivity = [
      ...recentAuditLogs.map((log) => ({
        id: `audit-${log.id}`,
        kind: 'ADMIN' as const,
        title: log.action.replace(/_/g, ' '),
        description: log.details || `${log.entityType} ${log.entityId ?? ''}`.trim(),
        actorName: log.admin.profile
          ? `${log.admin.profile.firstName} ${log.admin.profile.lastName}`.trim()
          : log.admin.email,
        createdAt: log.createdAt,
      })),
      ...recentExchanges.map((ex) => {
        const senderName = ex.sender.profile
          ? `${ex.sender.profile.firstName} ${ex.sender.profile.lastName}`.trim()
          : 'Student';
        const receiverName = ex.receiver.profile
          ? `${ex.receiver.profile.firstName} ${ex.receiver.profile.lastName}`.trim()
          : 'Student';
        return {
          id: `ex-${ex.id}`,
          kind: 'EXCHANGE' as const,
          title: `Exchange ${ex.status}`,
          description: `${senderName} ↔ ${receiverName} (${ex.offeredSkill.name} / ${ex.requestedSkill.name})`,
          actorName: senderName,
          createdAt: ex.createdAt,
        };
      }),
    ]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 8);

    return {
      range: query.range ?? '30d',
      stats: {
        totalUsers,
        activeUsers,
        blockedUsers,
        totalSkills,
        totalCategories,
        totalExchangeRequests,
        completedExchanges: completedExchangesDirect + completedExchangesViaSessions,
        openReports,
      },
      charts: {
        usersGrowth,
        exchangesByStatus,
        topSkillsByDemand,
      },
      pendingReports,
      topCategories,
      recentActivity,
    };
  }

  async getAnalytics(query: AdminRangeQueryDto) {
    const overview = await this.getOverview(query);
    const { days, startDate } = this.getRangeStart(query.range);

    const [sessionsInPeriod, exchangesInPeriod, reportsByStatusRaw] = await Promise.all([
      this.prisma.session.findMany({
        where: { createdAt: { gte: startDate } },
        select: { status: true, createdAt: true },
      }),
      this.prisma.exchangeRequest.findMany({
        where: { createdAt: { gte: startDate } },
        select: { status: true, createdAt: true },
      }),
      this.prisma.report.groupBy({
        by: ['status'],
        _count: { _all: true },
      }),
    ]);

    const dailyMap = new Map<
      string,
      { date: string; label: string; exchanges: number; sessionsCompleted: number; sessionsScheduled: number }
    >();
    for (let i = 0; i < days; i++) {
      const d = new Date(startDate);
      d.setUTCDate(startDate.getUTCDate() + i);
      const iso = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
      dailyMap.set(iso, { date: iso, label, exchanges: 0, sessionsCompleted: 0, sessionsScheduled: 0 });
    }

    for (const ex of exchangesInPeriod) {
      const b = dailyMap.get(ex.createdAt.toISOString().slice(0, 10));
      if (b) b.exchanges += 1;
    }

    for (const s of sessionsInPeriod) {
      const b = dailyMap.get(s.createdAt.toISOString().slice(0, 10));
      if (b) {
        if (s.status === SessionStatus.COMPLETED) b.sessionsCompleted += 1;
        else if (s.status === SessionStatus.SCHEDULED) b.sessionsScheduled += 1;
      }
    }

    return {
      ...overview,
      dailyActivity: Array.from(dailyMap.values()),
      reportsByStatus: reportsByStatusRaw.map((r) => ({
        status: r.status,
        count: r._count._all,
      })),
    };
  }

  async getStudents(query: AdminStudentsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 12;
    const skip = (page - 1) * limit;
    const search = query.search?.trim();

    const where: Prisma.UserWhereInput = {
      ...(query.status ? { status: query.status } : {}),
      ...(query.role ? { role: query.role } : {}),
      ...(search
        ? {
            OR: [
              { email: { contains: search, mode: 'insensitive' } },
              {
                profile: {
                  OR: [
                    { firstName: { contains: search, mode: 'insensitive' } },
                    { lastName: { contains: search, mode: 'insensitive' } },
                    { university: { contains: search, mode: 'insensitive' } },
                  ],
                },
              },
            ],
          }
        : {}),
    };

    let orderBy: Prisma.UserOrderByWithRelationInput = { createdAt: 'desc' };
    if (query.sortBy === 'oldest') orderBy = { createdAt: 'asc' };
    else if (query.sortBy === 'name') orderBy = { profile: { firstName: 'asc' } };

    const [data, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        select: {
          ...SAFE_USER_SELECT,
          _count: {
            select: {
              userSkills: true,
              learningGoals: true,
              sentRequests: true,
              receivedRequests: true,
              reportsReceived: true,
            },
          },
        },
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    };
  }

  async getStudentDetail(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        ...SAFE_USER_SELECT,
        userSkills: { include: { skill: { include: { category: true } } } },
        learningGoals: { include: { skill: { include: { category: true } } } },
        _count: {
          select: {
            sentRequests: true,
            receivedRequests: true,
            sessionsAsTeacher: { where: { status: 'COMPLETED' } },
            sessionsAsLearner: { where: { status: 'COMPLETED' } },
            reviewsReceived: true,
            reportsReceived: true,
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  async blockUser(adminId: string, targetId: string, dto: AdminActionReasonDto) {
    if (adminId === targetId) {
      throw new BadRequestException('You cannot block your own administrator account');
    }

    const target = await this.prisma.user.findUnique({
      where: { id: targetId },
      select: { id: true, role: true, status: true, email: true },
    });

    if (!target) {
      throw new NotFoundException('User not found');
    }

    if (target.role === UserRole.ADMIN) {
      const activeAdminCount = await this.prisma.user.count({
        where: { role: UserRole.ADMIN, status: UserStatus.ACTIVE },
      });
      if (activeAdminCount <= 1) {
        throw new BadRequestException('Cannot block the last remaining active administrator');
      }
    }

    if (target.status === UserStatus.SUSPENDED) {
      throw new ConflictException('User is already blocked');
    }

    const updated = await this.prisma.executeInTransaction(async (tx) => {
      const user = await tx.user.update({
        where: { id: targetId },
        data: {
          status: UserStatus.SUSPENDED,
          refreshToken: null, // Immediately revoke refresh token
        },
        select: SAFE_USER_SELECT,
      });

      await tx.notification.create({
        data: {
          userId: targetId,
          type: 'SYSTEM',
          title: 'Account Suspended',
          content: dto.reason?.trim()
            ? `Your account has been suspended by an administrator: ${dto.reason.trim()}`
            : 'Your account has been suspended by an administrator.',
        },
      });

      return user;
    });

    // Disconnect active Socket.IO connections immediately
    this.messagingGateway.disconnectUser(targetId);

    await this.logAction(
      adminId,
      'BLOCK_USER',
      'USER',
      targetId,
      dto.reason?.trim() || `Blocked ${target.email}`,
      targetId,
    );

    return updated;
  }

  async unblockUser(adminId: string, targetId: string, dto: AdminActionReasonDto) {
    const target = await this.prisma.user.findUnique({
      where: { id: targetId },
      select: { id: true, status: true, email: true },
    });

    if (!target) {
      throw new NotFoundException('User not found');
    }

    if (target.status === UserStatus.ACTIVE) {
      throw new ConflictException('User is already active');
    }

    const updated = await this.prisma.executeInTransaction(async (tx) => {
      const user = await tx.user.update({
        where: { id: targetId },
        data: { status: UserStatus.ACTIVE },
        select: SAFE_USER_SELECT,
      });

      const notif = await tx.notification.create({
        data: {
          userId: targetId,
          type: 'SYSTEM',
          title: 'Account Reactivated',
          content: 'Your SkillSwap account has been reactivated by an administrator.',
        },
      });

      this.notificationsService.emitExisting(targetId, notif);
      return user;
    });

    await this.logAction(
      adminId,
      'UNBLOCK_USER',
      'USER',
      targetId,
      dto.reason?.trim() || `Unblocked ${target.email}`,
      targetId,
    );

    return updated;
  }

  async getCategories(query: AdminPaginationDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;
    const search = query.search?.trim();

    const where: Prisma.SkillCategoryWhereInput = search
      ? {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { description: { contains: search, mode: 'insensitive' } },
          ],
        }
      : {};

    const [data, total] = await Promise.all([
      this.prisma.skillCategory.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
        include: {
          _count: { select: { skills: true } },
        },
      }),
      this.prisma.skillCategory.count({ where }),
    ]);

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    };
  }

  async createCategory(adminId: string, dto: CreateCategoryDto) {
    const created = await this.categoriesService.create(dto);
    await this.logAction(
      adminId,
      'CREATE_CATEGORY',
      'SKILL_CATEGORY',
      created.id,
      `Created category "${created.name}"`,
    );
    return created;
  }

  async updateCategory(adminId: string, id: string, dto: UpdateCategoryDto) {
    const updated = await this.categoriesService.update(id, dto);
    await this.logAction(
      adminId,
      'UPDATE_CATEGORY',
      'SKILL_CATEGORY',
      updated.id,
      `Updated category "${updated.name}"`,
    );
    return updated;
  }

  async deleteCategory(adminId: string, id: string) {
    const existing = await this.categoriesService.findById(id);
    const res = await this.categoriesService.remove(id);
    await this.logAction(
      adminId,
      'DELETE_CATEGORY',
      'SKILL_CATEGORY',
      id,
      `Deleted category "${existing.name}"`,
    );
    return res;
  }

  async getExchanges(query: AdminExchangesQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 12;
    const skip = (page - 1) * limit;
    const search = query.search?.trim();

    const where: Prisma.ExchangeRequestWhereInput = {
      ...(query.status ? { status: query.status } : {}),
      ...(search
        ? {
            OR: [
              { offeredSkill: { name: { contains: search, mode: 'insensitive' } } },
              { requestedSkill: { name: { contains: search, mode: 'insensitive' } } },
              { sender: { email: { contains: search, mode: 'insensitive' } } },
              { receiver: { email: { contains: search, mode: 'insensitive' } } },
              {
                sender: {
                  profile: {
                    OR: [
                      { firstName: { contains: search, mode: 'insensitive' } },
                      { lastName: { contains: search, mode: 'insensitive' } },
                    ],
                  },
                },
              },
              {
                receiver: {
                  profile: {
                    OR: [
                      { firstName: { contains: search, mode: 'insensitive' } },
                      { lastName: { contains: search, mode: 'insensitive' } },
                    ],
                  },
                },
              },
            ],
          }
        : {}),
    };

    const [data, total] = await Promise.all([
      this.prisma.exchangeRequest.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          sender: { select: SAFE_USER_SELECT },
          receiver: { select: SAFE_USER_SELECT },
          offeredSkill: { include: { category: true } },
          requestedSkill: { include: { category: true } },
          _count: { select: { sessions: true } },
        },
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

  async getReports(query: AdminReportsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 12;
    const skip = (page - 1) * limit;
    const search = query.search?.trim();

    let statusFilter: Prisma.ReportWhereInput = {};
    if (query.status) {
      statusFilter = { status: query.status };
    } else if (query.filter === 'pending') {
      statusFilter = { status: { in: [ReportStatus.OPEN, ReportStatus.UNDER_REVIEW] } };
    } else if (query.filter === 'resolved') {
      statusFilter = { status: { in: [ReportStatus.RESOLVED, ReportStatus.DISMISSED] } };
    }

    const where: Prisma.ReportWhereInput = {
      ...statusFilter,
      ...(search
        ? {
            OR: [
              { description: { contains: search, mode: 'insensitive' } },
              { resolution: { contains: search, mode: 'insensitive' } },
              { target: { email: { contains: search, mode: 'insensitive' } } },
              { filer: { email: { contains: search, mode: 'insensitive' } } },
            ],
          }
        : {}),
    };

    const [data, total] = await Promise.all([
      this.prisma.report.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          filer: { select: SAFE_USER_SELECT },
          target: { select: SAFE_USER_SELECT },
          resolvedBy: { select: SAFE_USER_SELECT },
          review: {
            select: { id: true, rating: true, comment: true },
          },
        },
      }),
      this.prisma.report.count({ where }),
    ]);

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    };
  }

  async resolveReport(adminId: string, reportId: string, dto: ResolveReportDto) {
    const existing = await this.prisma.report.findUnique({
      where: { id: reportId },
    });

    if (!existing) {
      throw new NotFoundException('Report not found');
    }

    if (
      existing.status === ReportStatus.RESOLVED ||
      existing.status === ReportStatus.DISMISSED
    ) {
      throw new BadRequestException('This report has already been finalized');
    }

    const updated = await this.prisma.executeInTransaction(async (tx) => {
      const report = await tx.report.update({
        where: { id: reportId },
        data: {
          status: dto.status as ReportStatus,
          resolution: dto.resolution?.trim() || null,
          resolvedById: adminId,
          resolvedAt: new Date(),
        },
        include: {
          filer: { select: SAFE_USER_SELECT },
          target: { select: SAFE_USER_SELECT },
          resolvedBy: { select: SAFE_USER_SELECT },
          review: { select: { id: true, rating: true, comment: true } },
        },
      });

      const notif = await tx.notification.create({
        data: {
          userId: existing.filerId,
          type: 'REPORT_UPDATE',
          title: `Report ${dto.status === 'RESOLVED' ? 'Resolved' : 'Dismissed'}`,
          content: dto.resolution?.trim()
            ? `Your report has been ${dto.status.toLowerCase()}: ${dto.resolution.trim()}`
            : `Your report has been marked as ${dto.status.toLowerCase()}.`,
          referenceId: report.id,
          referenceType: 'REPORT',
        },
      });

      this.notificationsService.emitExisting(existing.filerId, notif);
      return report;
    });

    await this.logAction(
      adminId,
      dto.status === 'RESOLVED' ? 'RESOLVE_REPORT' : 'DISMISS_REPORT',
      'REPORT',
      reportId,
      dto.resolution?.trim() || `Marked report ${dto.status}`,
      existing.targetId,
    );

    return updated;
  }

  async getActivity(query: AdminActivityQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;
    const search = query.search?.trim();

    const where: Prisma.AdminAuditLogWhereInput = {
      ...(query.action ? { action: query.action } : {}),
      ...(search
        ? {
            OR: [
              { action: { contains: search, mode: 'insensitive' } },
              { details: { contains: search, mode: 'insensitive' } },
              { entityType: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [data, total] = await Promise.all([
      this.prisma.adminAuditLog.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          admin: { select: SAFE_USER_SELECT },
          targetUser: { select: SAFE_USER_SELECT },
        },
      }),
      this.prisma.adminAuditLog.count({ where }),
    ]);

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    };
  }

  private escapeCsv(value: unknown): string {
    if (value === null || value === undefined) return '';
    let str = String(value);
    if (/^[=+\-@]/.test(str)) {
      str = `'${str}`;
    }
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  }

  async exportCsv(resource: 'students' | 'exchanges' | 'reports' | 'categories'): Promise<string> {
    if (resource === 'students') {
      const users = await this.prisma.user.findMany({
        orderBy: { createdAt: 'desc' },
        select: {
          ...SAFE_USER_SELECT,
          _count: { select: { userSkills: true, learningGoals: true } },
        },
      });
      const header = ['ID', 'Name', 'Email', 'Role', 'Status', 'University', 'Skills', 'Goals', 'Joined'];
      const rows = users.map((u) => [
        u.id,
        u.profile ? `${u.profile.firstName} ${u.profile.lastName}`.trim() : '',
        u.email,
        u.role,
        u.status,
        u.profile?.university || '',
        u._count.userSkills,
        u._count.learningGoals,
        u.createdAt.toISOString(),
      ]);
      return [header, ...rows].map((r) => r.map((c) => this.escapeCsv(c)).join(',')).join('\n');
    }

    if (resource === 'exchanges') {
      const exchanges = await this.prisma.exchangeRequest.findMany({
        orderBy: { createdAt: 'desc' },
        include: {
          sender: { select: SAFE_USER_SELECT },
          receiver: { select: SAFE_USER_SELECT },
          offeredSkill: { select: { name: true } },
          requestedSkill: { select: { name: true } },
        },
      });
      const header = ['ID', 'Sender', 'Receiver', 'Offered Skill', 'Requested Skill', 'Status', 'Created'];
      const rows = exchanges.map((e) => [
        e.id,
        e.sender.email,
        e.receiver.email,
        e.offeredSkill.name,
        e.requestedSkill.name,
        e.status,
        e.createdAt.toISOString(),
      ]);
      return [header, ...rows].map((r) => r.map((c) => this.escapeCsv(c)).join(',')).join('\n');
    }

    if (resource === 'reports') {
      const reports = await this.prisma.report.findMany({
        orderBy: { createdAt: 'desc' },
        include: {
          filer: { select: { email: true } },
          target: { select: { email: true } },
        },
      });
      const header = ['ID', 'Context', 'Reason', 'Status', 'Filer', 'Target', 'Description', 'Resolution', 'Created'];
      const rows = reports.map((r) => [
        r.id,
        r.contextType,
        r.reason,
        r.status,
        r.filer.email,
        r.target.email,
        r.description,
        r.resolution || '',
        r.createdAt.toISOString(),
      ]);
      return [header, ...rows].map((r) => r.map((c) => this.escapeCsv(c)).join(',')).join('\n');
    }

    const categories = await this.prisma.skillCategory.findMany({
      orderBy: { sortOrder: 'asc' },
      include: { _count: { select: { skills: true } } },
    });
    const header = ['ID', 'Name', 'Slug', 'Skills Count', 'Description'];
    const rows = categories.map((c) => [c.id, c.name, c.slug, c._count.skills, c.description || '']);
    return [header, ...rows].map((r) => r.map((c) => this.escapeCsv(c)).join(',')).join('\n');
  }
}

