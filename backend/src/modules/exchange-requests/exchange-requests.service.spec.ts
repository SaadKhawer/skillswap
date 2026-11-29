import { BadRequestException, ConflictException, ForbiddenException } from '@nestjs/common';
import { ExchangeRequestStatus } from '@prisma/client';
import { ExchangeRequestsService } from './exchange-requests.service';

describe('ExchangeRequestsService', () => {
  let service: ExchangeRequestsService;
  let prisma: any;
  let notificationsService: any;
  let emailService: any;

  beforeEach(() => {
    prisma = {
      executeInTransaction: jest.fn((cb: any) => cb(prisma)),
      user: {
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      userSkill: {
        findUnique: jest.fn(),
      },
      exchangeRequest: {
        findFirst: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      notification: {
        create: jest.fn(),
      },
    };
    notificationsService = {
      emitExisting: jest.fn(),
    };
    emailService = {
      sendExchangeRequest: jest.fn(),
      sendExchangeAccepted: jest.fn(),
      sendExchangeRejected: jest.fn(),
    };

    service = new ExchangeRequestsService(prisma, notificationsService, emailService);
  });

  it('prevents sending an exchange request to yourself', async () => {
    await expect(
      service.create('user-1', {
        receiverId: 'user-1',
        offeredSkillId: 'skill-a',
        requestedSkillId: 'skill-b',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('prevents duplicate active exchange requests for same pair and skills', async () => {
    prisma.user.findUnique
      .mockResolvedValueOnce({ id: 'u1', status: 'ACTIVE', profile: { firstName: 'A', lastName: 'B' } })
      .mockResolvedValueOnce({ id: 'u2', status: 'ACTIVE', profile: { firstName: 'C', lastName: 'D' } });
    prisma.userSkill.findUnique
      .mockResolvedValueOnce({ skill: { id: 's1', name: 'React' } })
      .mockResolvedValueOnce({ skill: { id: 's2', name: 'Python' } });
    prisma.exchangeRequest.findFirst.mockResolvedValue({
      id: 'existing-1',
      status: ExchangeRequestStatus.PENDING,
    });

    await expect(
      service.create('u1', {
        receiverId: 'u2',
        offeredSkillId: 's1',
        requestedSkillId: 's2',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('only allows the request recipient to accept a pending request', async () => {
    prisma.exchangeRequest.findUnique.mockResolvedValue({
      id: 'req-1',
      senderId: 'u1',
      receiverId: 'u2',
      status: ExchangeRequestStatus.PENDING,
      receiver: { profile: { firstName: 'C', lastName: 'D' } },
      offeredSkill: { name: 'React' },
      requestedSkill: { name: 'Python' },
    });

    await expect(service.accept('u1', 'req-1')).rejects.toThrow(ForbiddenException);
  });

  it('rejects accepting a request that is already cancelled', async () => {
    prisma.exchangeRequest.findUnique.mockResolvedValue({
      id: 'req-1',
      senderId: 'u1',
      receiverId: 'u2',
      status: ExchangeRequestStatus.CANCELLED,
      receiver: { profile: { firstName: 'C', lastName: 'D' } },
      offeredSkill: { name: 'React' },
      requestedSkill: { name: 'Python' },
    });

    await expect(service.accept('u2', 'req-1')).rejects.toThrow(BadRequestException);
  });
});
