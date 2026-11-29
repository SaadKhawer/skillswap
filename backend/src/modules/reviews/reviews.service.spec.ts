import { BadRequestException, ConflictException, ForbiddenException } from '@nestjs/common';
import { SessionStatus } from '@prisma/client';
import { ReviewsService } from './reviews.service';

describe('ReviewsService', () => {
  let service: ReviewsService;
  let prisma: any;
  let notificationsService: any;
  let emailService: any;

  beforeEach(() => {
    prisma = {
      executeInTransaction: jest.fn((cb: any) => cb(prisma)),
      session: {
        findUnique: jest.fn(),
      },
      review: {
        aggregate: jest.fn(),
        findUnique: jest.fn(),
      },
    };
    notificationsService = {
      emitExisting: jest.fn(),
    };
    emailService = {
      sendNewReview: jest.fn(),
    };
    service = new ReviewsService(prisma, notificationsService, emailService);
  });

  it('calculates real average rating from database aggregates and returns 0 when none', async () => {
    prisma.review.aggregate.mockResolvedValueOnce({ _avg: { rating: 4.6666 }, _count: { rating: 3 } });
    expect(await service.getRatingStats('u1')).toEqual({ averageRating: 4.67, totalReviews: 3 });

    prisma.review.aggregate.mockResolvedValueOnce({ _avg: { rating: null }, _count: { rating: 0 } });
    expect(await service.getRatingStats('u2')).toEqual({ averageRating: 0, totalReviews: 0 });
  });

  it('forbids users who did not participate in the session from reviewing', async () => {
    prisma.session.findUnique.mockResolvedValue({
      id: 'sess-1',
      teacherId: 'u1',
      learnerId: 'u2',
      status: SessionStatus.COMPLETED,
    });

    await expect(
      service.create('outsider', { sessionId: 'sess-1', rating: 5, comment: 'Great!' }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('rejects reviewing a scheduled session that is not completed', async () => {
    prisma.session.findUnique.mockResolvedValue({
      id: 'sess-1',
      teacherId: 'u1',
      learnerId: 'u2',
      status: SessionStatus.SCHEDULED,
    });

    await expect(
      service.create('u2', { sessionId: 'sess-1', rating: 5, comment: 'Great!' }),
    ).rejects.toThrow(BadRequestException);
  });

  it('prevents duplicate review for the same completed session', async () => {
    prisma.session.findUnique.mockResolvedValue({
      id: 'sess-1',
      teacherId: 'u1',
      learnerId: 'u2',
      status: SessionStatus.COMPLETED,
    });
    prisma.review.findUnique.mockResolvedValue({ id: 'rev-1' });

    await expect(
      service.create('u2', { sessionId: 'sess-1', rating: 5, comment: 'Again' }),
    ).rejects.toThrow(ConflictException);
  });
});
