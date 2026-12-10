import { BadRequestException, NotFoundException } from '@nestjs/common';
import { CreditTxType } from '@prisma/client';
import { CreditsService } from './credits.service';

describe('CreditsService', () => {
  let service: CreditsService;
  let prisma: any;

  beforeEach(() => {
    prisma = {
      creditTransaction: {
        count: jest.fn(),
        create: jest.fn(),
        findMany: jest.fn(),
      },
      user: {
        findUnique: jest.fn(),
        findMany: jest.fn(),
        update: jest.fn(),
      },
      session: {
        count: jest.fn(),
        findMany: jest.fn(),
      },
      review: {
        count: jest.fn(),
        findMany: jest.fn(),
        aggregate: jest.fn(),
      },
      sessionStudyGuide: {
        count: jest.fn(),
        findMany: jest.fn(),
      },
      userBadge: {
        findMany: jest.fn(),
        createMany: jest.fn(),
      },
      skill: {
        findUnique: jest.fn(),
      },
      certificate: {
        findMany: jest.fn(),
        findFirst: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
    };
    service = new CreditsService(prisma);
  });

  it('transfers +1 credit to teacher and -1 to learner without going below 0', async () => {
    prisma.user.update.mockResolvedValueOnce({ skillCredits: 4 });
    prisma.user.findUnique.mockResolvedValueOnce({ skillCredits: 2 });
    prisma.user.update.mockResolvedValueOnce({ skillCredits: 1 });

    await service.recordSessionCompletionCredits(prisma, {
      sessionId: 'sess-1',
      teacherId: 'teacher-1',
      learnerId: 'learner-1',
      skillName: 'React',
    });

    expect(prisma.creditTransaction.create).toHaveBeenNthCalledWith(1, {
      data: expect.objectContaining({
        userId: 'teacher-1',
        amount: 1,
        balanceAfter: 4,
        type: CreditTxType.SESSION_TAUGHT,
      }),
    });
    expect(prisma.creditTransaction.create).toHaveBeenNthCalledWith(2, {
      data: expect.objectContaining({
        userId: 'learner-1',
        amount: -1,
        balanceAfter: 1,
        type: CreditTxType.SESSION_LEARNED,
      }),
    });
  });

  it('awards qualified badges without duplicating already-owned badges', async () => {
    prisma.session.count
      .mockResolvedValueOnce(3) // taught
      .mockResolvedValueOnce(2); // learned (total 5)
    prisma.review.count.mockResolvedValueOnce(1);
    prisma.sessionStudyGuide.count.mockResolvedValueOnce(1);
    prisma.userBadge.findMany.mockResolvedValueOnce([{ slug: 'FIRST_SWAP' }]);

    const awarded = await service.evaluateAndAwardBadges('u1');
    const slugs = awarded.map((b) => b.slug);

    expect(slugs).toEqual([
      'CAMPUS_MENTOR',
      'FIVE_STAR_PEER',
      'QUIZ_MASTER',
      'COLLABORATIVE_PEER',
    ]);
    expect(prisma.userBadge.createMany).toHaveBeenCalledTimes(1);
  });

  it('requires at least one completed teaching session before issuing a skill certificate', async () => {
    prisma.skill.findUnique.mockResolvedValue({ id: 'sk-1', name: 'TypeScript' });
    prisma.session.findMany.mockResolvedValue([]);
    prisma.review.aggregate.mockResolvedValue({ _avg: { rating: null } });

    await expect(service.issueCertificate('u1', 'sk-1')).rejects.toThrow(BadRequestException);
  });

  it('throws NotFoundException for an unknown certificate verification code', async () => {
    prisma.certificate.findUnique.mockResolvedValue(null);
    await expect(service.verifyCertificate('SS-2026-INVALID')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('computes real XP, tier, streak, and 112-day heatmap from completed sessions and quizzes', async () => {
    const today = new Date();
    prisma.session.findMany.mockResolvedValueOnce([
      { teacherId: 'u1', learnerId: 'u2', endedAt: today, scheduledAt: today },
      { teacherId: 'u3', learnerId: 'u1', endedAt: today, scheduledAt: today },
    ]);
    prisma.review.findMany.mockResolvedValueOnce([{ createdAt: today }]);
    prisma.sessionStudyGuide.findMany.mockResolvedValueOnce([{ completedAt: today, updatedAt: today }]);

    const metrics = await service.getActivityMetrics('u1');
    // 50 (taught) + 30 (learned) + 25 (quiz) + 15 (review) = 120 XP -> Apprentice Swapper
    expect(metrics.xp).toBe(120);
    expect(metrics.tier).toBe('Apprentice Swapper');
    expect(metrics.heatmap).toHaveLength(112);
    expect(metrics.currentStreakWeeks).toBe(1);
  });
});
