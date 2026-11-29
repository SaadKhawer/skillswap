import { ConfigService } from '@nestjs/config';
import { EmailStatus } from '@prisma/client';
import { EmailService } from './email.service';

describe('EmailService', () => {
  let prisma: any;
  let config: jest.Mocked<ConfigService>;

  beforeEach(() => {
    prisma = {
      user: { findUnique: jest.fn() },
      emailLog: { create: jest.fn(), findMany: jest.fn() },
    };
    config = {
      get: jest.fn((key: string) => {
        if (key === 'FRONTEND_URL') return 'http://localhost:5173';
        return undefined; // SMTP not configured in unit tests
      }),
    } as any;
  });

  it('logs SKIPPED when SMTP is not configured without throwing', async () => {
    const service = new EmailService(config, prisma);
    prisma.user.findUnique.mockResolvedValue({ emailNotifications: true });

    await service.sendExchangeRequest({
      userId: 'u2',
      toEmail: 'sara@uni.edu',
      toName: 'Sara',
      senderName: 'Ali',
      offeredSkill: 'React',
      requestedSkill: 'Python',
    });

    expect(service.isConfigured()).toBe(false);
    expect(prisma.emailLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: 'u2',
          recipientEmail: 'sara@uni.edu',
          eventType: 'EXCHANGE_REQUEST',
          status: EmailStatus.SKIPPED,
        }),
      }),
    );
  });

  it('respects user opt-out for non-security emails', async () => {
    const service = new EmailService(config, prisma);
    prisma.user.findUnique.mockResolvedValue({ emailNotifications: false });

    await service.sendSessionCompleted({
      userId: 'u1',
      toEmail: 'ali@uni.edu',
      toName: 'Ali',
      actorName: 'Sara',
      skillName: 'React',
    });

    expect(prisma.emailLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: EmailStatus.SKIPPED,
          error: 'Recipient disabled email notifications',
        }),
      }),
    );
  });
});
