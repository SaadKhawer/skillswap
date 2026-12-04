import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreditTxType, Prisma, SessionStatus, UserRole, UserStatus } from '@prisma/client';
import * as crypto from 'crypto';
import { PrismaService } from '../../common/prisma/prisma.service';
import { BADGE_CATALOG } from './credits.constants';

type DbClient = Prisma.TransactionClient | PrismaService;

@Injectable()
export class CreditsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Ensure existing users who registered before Skill Credits existed get their starter ledger row.
   */
  async ensureStarterLedger(userId: string) {
    const existingCount = await this.prisma.creditTransaction.count({
      where: { userId },
    });
    if (existingCount > 0) return;

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, skillCredits: true },
    });
    if (!user) return;

    const initialBalance = user.skillCredits ?? 3;
    await this.prisma.creditTransaction.create({
      data: {
        userId,
        amount: initialBalance,
        balanceAfter: initialBalance,
        type: CreditTxType.STARTER_BONUS,
        description: 'Welcome starter SkillSwap credits',
      },
    });
  }

  /**
   * Record time-credit transfers when a peer session completes:
   * teacher gains +1 credit and learner spends 1 credit (never dropping below 0).
   */
  async recordSessionCompletionCredits(
    tx: Prisma.TransactionClient,
    params: {
      sessionId: string;
      teacherId: string;
      learnerId: string;
      skillName: string;
    },
  ) {
    const { sessionId, teacherId, learnerId, skillName } = params;

    const updatedTeacher = await tx.user.update({
      where: { id: teacherId },
      data: { skillCredits: { increment: 1 } },
      select: { skillCredits: true },
    });

    await tx.creditTransaction.create({
      data: {
        userId: teacherId,
        amount: 1,
        balanceAfter: updatedTeacher.skillCredits,
        type: CreditTxType.SESSION_TAUGHT,
        description: `Taught ${skillName} session`,
        sessionId,
      },
    });

    const learner = await tx.user.findUnique({
      where: { id: learnerId },
      select: { skillCredits: true },
    });

    const currentLearnerCredits = learner?.skillCredits ?? 0;
    const spendAmount = currentLearnerCredits > 0 ? -1 : 0;
    const nextLearnerCredits = Math.max(0, currentLearnerCredits + spendAmount);

    if (spendAmount !== 0) {
      await tx.user.update({
        where: { id: learnerId },
        data: { skillCredits: nextLearnerCredits },
      });
    }

    await tx.creditTransaction.create({
      data: {
        userId: learnerId,
        amount: spendAmount,
        balanceAfter: nextLearnerCredits,
        type: CreditTxType.SESSION_LEARNED,
        description:
          spendAmount !== 0
            ? `Learned ${skillName} in peer session`
            : `Learned ${skillName} (free grace session)`,
        sessionId,
      },
    });
  }

  /**
   * Evaluate milestone rules against live DB state and award any newly unlocked badges.
   */
  async evaluateAndAwardBadges(userId: string, client: DbClient = this.prisma) {
    const [taughtCount, learnedCount, fiveStarCount, highQuizCount, existingBadges] =
      await Promise.all([
        client.session.count({
          where: { teacherId: userId, status: SessionStatus.COMPLETED },
        }),
        client.session.count({
          where: { learnerId: userId, status: SessionStatus.COMPLETED },
        }),
        client.review.count({
          where: { targetId: userId, rating: 5 },
        }),
        client.sessionStudyGuide.count({
          where: {
            learnerScore: { gte: 80 },
            session: { OR: [{ teacherId: userId }, { learnerId: userId }] },
          },
        }),
        client.userBadge.findMany({
          where: { userId },
          select: { slug: true },
        }),
      ]);

    const owned = new Set(existingBadges.map((b) => b.slug));
    const totalSessions = taughtCount + learnedCount;

    const qualified: Record<string, boolean> = {
      FIRST_SWAP: totalSessions >= 1,
      CAMPUS_MENTOR: taughtCount >= 3,
      FIVE_STAR_PEER: fiveStarCount >= 1,
      QUIZ_MASTER: highQuizCount >= 1,
      COLLABORATIVE_PEER: totalSessions >= 5,
    };

    const newlyAwarded = BADGE_CATALOG.filter((b) => qualified[b.slug] && !owned.has(b.slug));
    if (newlyAwarded.length === 0) return [];

    await client.userBadge.createMany({
      data: newlyAwarded.map((b) => ({
        userId,
        slug: b.slug,
        name: b.name,
        description: b.description,
        icon: b.icon,
      })),
      skipDuplicates: true,
    });

    return newlyAwarded;
  }

  async getMyCreditsOverview(userId: string) {
    await this.ensureStarterLedger(userId);
    await this.evaluateAndAwardBadges(userId);

    const [user, transactions, badges, taughtCount, learnedCount] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, skillCredits: true },
      }),
      this.prisma.creditTransaction.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 30,
      }),
      this.prisma.userBadge.findMany({
        where: { userId },
        orderBy: { awardedAt: 'desc' },
      }),
      this.prisma.session.count({
        where: { teacherId: userId, status: SessionStatus.COMPLETED },
      }),
      this.prisma.session.count({
        where: { learnerId: userId, status: SessionStatus.COMPLETED },
      }),
    ]);

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const totalEarned = transactions
      .filter((t) => t.amount > 0)
      .reduce((acc, t) => acc + t.amount, 0);
    const totalSpent = transactions
      .filter((t) => t.amount < 0)
      .reduce((acc, t) => acc + Math.abs(t.amount), 0);

    return {
      balance: user.skillCredits,
      totalEarned,
      totalSpent,
      completedTaught: taughtCount,
      completedLearned: learnedCount,
      transactions,
      badges,
      badgeCatalog: BADGE_CATALOG.map((def) => ({
        ...def,
        unlocked: badges.some((b) => b.slug === def.slug),
        awardedAt: badges.find((b) => b.slug === def.slug)?.awardedAt ?? null,
      })),
    };
  }

  async getLeaderboard(limit = 10) {
    const safeLimit = Math.min(Math.max(limit, 1), 25);

    const students = await this.prisma.user.findMany({
      where: { role: UserRole.STUDENT, status: UserStatus.ACTIVE },
      select: {
        id: true,
        skillCredits: true,
        profile: {
          select: {
            firstName: true,
            lastName: true,
            avatar: true,
            university: true,
            department: true,
          },
        },
        _count: {
          select: {
            sessionsAsTeacher: { where: { status: SessionStatus.COMPLETED } },
            sessionsAsLearner: { where: { status: SessionStatus.COMPLETED } },
            badges: true,
            certificates: true,
          },
        },
        reviewsReceived: {
          select: { rating: true },
        },
      },
      take: 100,
    });

    const ranked = students
      .map((s) => {
        const reviews = s.reviewsReceived;
        const avgRating =
          reviews.length > 0
            ? Number(
                (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(2),
              )
            : 0;
        const taughtCount = s._count.sessionsAsTeacher;
        const learnedCount = s._count.sessionsAsLearner;
        const score = taughtCount * 10 + s.skillCredits * 2 + avgRating * 3 + s._count.badges * 2;

        return {
          userId: s.id,
          name: s.profile
            ? `${s.profile.firstName} ${s.profile.lastName}`.trim() || 'Student'
            : 'Student',
          avatar: s.profile?.avatar ?? null,
          university: s.profile?.university ?? null,
          department: s.profile?.department ?? null,
          skillCredits: s.skillCredits,
          sessionsTaught: taughtCount,
          sessionsLearned: learnedCount,
          badgesCount: s._count.badges,
          certificatesCount: s._count.certificates,
          averageRating: avgRating,
          reviewsCount: reviews.length,
          score,
        };
      })
      .sort(
        (a, b) =>
          b.sessionsTaught - a.sessionsTaught ||
          b.averageRating - a.averageRating ||
          b.skillCredits - a.skillCredits,
      )
      .slice(0, safeLimit)
      .map((entry, idx) => ({
        rank: idx + 1,
        ...entry,
      }));

    return { leaderboard: ranked };
  }

  async getMyCertificates(userId: string) {
    const [issued, taughtSessions, reviews] = await Promise.all([
      this.prisma.certificate.findMany({
        where: { userId },
        orderBy: { issuedAt: 'desc' },
      }),
      this.prisma.session.findMany({
        where: { teacherId: userId, status: SessionStatus.COMPLETED },
        include: { skill: true },
      }),
      this.prisma.review.aggregate({
        where: { targetId: userId },
        _avg: { rating: true },
      }),
    ]);

    const bySkill = new Map<
      string,
      { skillId: string; skillName: string; sessionsTaught: number; totalMinutes: number }
    >();

    for (const s of taughtSessions) {
      const prev = bySkill.get(s.skillId);
      const mins = s.duration ?? 60;
      if (prev) {
        prev.sessionsTaught += 1;
        prev.totalMinutes += mins;
      } else {
        bySkill.set(s.skillId, {
          skillId: s.skillId,
          skillName: s.skill.name,
          sessionsTaught: 1,
          totalMinutes: mins,
        });
      }
    }

    const issuedSet = new Set(issued.map((c) => c.skillName.toLowerCase()));
    const eligibleSkills = Array.from(bySkill.values()).map((item) => ({
      ...item,
      hoursTaught: Number((item.totalMinutes / 60).toFixed(1)),
      alreadyIssued: issuedSet.has(item.skillName.toLowerCase()),
    }));

    return {
      issued,
      eligibleSkills,
      averageRating: reviews._avg.rating ? Number(reviews._avg.rating.toFixed(2)) : 0,
    };
  }

  async issueCertificate(userId: string, skillId: string) {
    const skill = await this.prisma.skill.findUnique({ where: { id: skillId } });
    if (!skill) {
      throw new NotFoundException('Skill not found');
    }

    const [taughtSessions, ratingAgg] = await Promise.all([
      this.prisma.session.findMany({
        where: {
          teacherId: userId,
          skillId,
          status: SessionStatus.COMPLETED,
        },
        select: { id: true, duration: true },
      }),
      this.prisma.review.aggregate({
        where: { targetId: userId },
        _avg: { rating: true },
      }),
    ]);

    if (taughtSessions.length === 0) {
      throw new BadRequestException(
        `Complete at least 1 teaching session in "${skill.name}" to unlock a verified certificate.`,
      );
    }

    const totalMinutes = taughtSessions.reduce((sum, s) => sum + (s.duration ?? 60), 0);
    const hoursTaught = Number((totalMinutes / 60).toFixed(1));
    const averageRating = ratingAgg._avg.rating
      ? Number(ratingAgg._avg.rating.toFixed(2))
      : 0;

    const existing = await this.prisma.certificate.findFirst({
      where: { userId, skillName: skill.name },
    });

    if (existing) {
      return this.prisma.certificate.update({
        where: { id: existing.id },
        data: {
          sessionsCount: taughtSessions.length,
          hoursTaught,
          averageRating,
        },
      });
    }

    const year = new Date().getFullYear();
    const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
    const verificationCode = `SS-${year}-${suffix}`;

    return this.prisma.certificate.create({
      data: {
        verificationCode,
        userId,
        skillName: skill.name,
        title: `Verified Peer Mentor — ${skill.name}`,
        sessionsCount: taughtSessions.length,
        hoursTaught,
        averageRating,
      },
    });
  }

  async verifyCertificate(code: string) {
    const cleanCode = code.trim().toUpperCase();
    if (!cleanCode) {
      throw new BadRequestException('Verification code is required');
    }

    const cert = await this.prisma.certificate.findUnique({
      where: { verificationCode: cleanCode },
      include: {
        user: {
          select: {
            id: true,
            createdAt: true,
            profile: {
              select: {
                firstName: true,
                lastName: true,
                avatar: true,
                university: true,
                department: true,
              },
            },
          },
        },
      },
    });

    if (!cert) {
      throw new NotFoundException(`No verified certificate found for code "${cleanCode}"`);
    }

    const holderName = cert.user?.profile
      ? `${cert.user.profile.firstName} ${cert.user.profile.lastName}`.trim() || 'SkillSwap Mentor'
      : 'SkillSwap Mentor';

    return {
      valid: true,
      certificate: {
        id: cert.id,
        verificationCode: cert.verificationCode,
        title: cert.title,
        skillName: cert.skillName,
        sessionsCount: cert.sessionsCount,
        hoursTaught: cert.hoursTaught,
        averageRating: cert.averageRating,
        issuedAt: cert.issuedAt,
        holder: {
          id: cert.user.id,
          name: holderName,
          avatar: cert.user.profile?.avatar ?? null,
          university: cert.user.profile?.university ?? null,
          department: cert.user.profile?.department ?? null,
        },
      },
    };
  }
}
