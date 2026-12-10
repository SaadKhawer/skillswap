import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { ExchangeRequestStatus, SessionMode, SessionStatus } from '@prisma/client';
import { SessionsService } from './sessions.service';

describe('SessionsService', () => {
  let service: SessionsService;
  let prisma: any;
  let notificationsService: any;
  let emailService: any;

  beforeEach(() => {
    prisma = {
      executeInTransaction: jest.fn((cb: any) => cb(prisma)),
      exchangeRequest: { findUnique: jest.fn() },
      session: {
        create: jest.fn(),
        findUnique: jest.fn(),
        findMany: jest.fn().mockResolvedValue([]),
        update: jest.fn(),
      },
      user: { update: jest.fn() },
      notification: { create: jest.fn() },
    };
    notificationsService = { emitExisting: jest.fn() };
    emailService = {
      sendSessionScheduled: jest.fn(),
      sendSessionRescheduled: jest.fn(),
      sendSessionCompleted: jest.fn(),
      sendSessionCancelled: jest.fn(),
    };
    service = new SessionsService(prisma, notificationsService, emailService);
  });

  it('updates collaborative notes for a participant and rejects outsiders', async () => {
    prisma.session.findUnique.mockResolvedValueOnce({
      id: 'sess-1',
      teacherId: 'u1',
      learnerId: 'u2',
      notesLanguage: 'markdown',
    });
    prisma.session.update.mockResolvedValueOnce({
      id: 'sess-1',
      collaborativeNotes: 'console.log("hello")',
      notesLanguage: 'javascript',
      notesUpdatedAt: new Date(),
    });

    const saved = await service.updateCollaborativeNotes('u1', 'sess-1', {
      collaborativeNotes: 'console.log("hello")',
      notesLanguage: 'javascript',
    });
    expect(saved.notesLanguage).toBe('javascript');

    prisma.session.findUnique.mockResolvedValueOnce({
      id: 'sess-1',
      teacherId: 'u1',
      learnerId: 'u2',
      notesLanguage: 'markdown',
    });
    await expect(
      service.updateCollaborativeNotes('u3', 'sess-1', { collaborativeNotes: 'hack' }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('prevents double-booking when an overlapping active session already exists', async () => {
    const futureDate = new Date(Date.now() + 24 * 60 * 60 * 1000);
    prisma.exchangeRequest.findUnique.mockResolvedValue({
      id: 'ex-1',
      senderId: 'u1',
      receiverId: 'u2',
      offeredSkillId: 'skill-1',
      requestedSkillId: 'skill-2',
      status: ExchangeRequestStatus.ACCEPTED,
      sender: { id: 'u1', email: 'u1@uni.edu', profile: { firstName: 'Ali', lastName: 'Khan' } },
      receiver: { id: 'u2', email: 'u2@uni.edu', profile: { firstName: 'Sara', lastName: 'Ahmed' } },
    });
    prisma.session.findMany.mockResolvedValueOnce([
      { id: 'existing-sess', scheduledAt: futureDate, duration: 60 },
    ]);

    await expect(
      service.create('u1', {
        exchangeRequestId: 'ex-1',
        skillId: 'skill-2',
        scheduledAt: new Date(futureDate.getTime() + 15 * 60 * 1000).toISOString(),
        duration: 60,
        mode: SessionMode.ONLINE,
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('auto-generates a Jitsi Meet link and room slug for online sessions when no custom link is given', async () => {
    const futureDate = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    prisma.exchangeRequest.findUnique.mockResolvedValue({
      id: 'ex-1',
      senderId: 'u1',
      receiverId: 'u2',
      offeredSkillId: 'skill-1',
      requestedSkillId: 'skill-2',
      status: ExchangeRequestStatus.ACCEPTED,
      sender: { id: 'u1', email: 'u1@uni.edu', profile: { firstName: 'Ali', lastName: 'Khan' } },
      receiver: { id: 'u2', email: 'u2@uni.edu', profile: { firstName: 'Sara', lastName: 'Ahmed' } },
    });
    prisma.session.create.mockImplementation(async ({ data }: any) => ({
      id: 'sess-1',
      ...data,
      skill: { id: 'skill-2', name: 'React' },
    }));
    prisma.notification.create.mockResolvedValue({ id: 'notif-1' });

    const created = await service.create('u1', {
      exchangeRequestId: 'ex-1',
      skillId: 'skill-2',
      scheduledAt: futureDate,
      duration: 60,
      mode: SessionMode.ONLINE,
    });

    expect(created.meetingRoom).toMatch(/^skillswap-[a-f0-9]{12}$/);
    expect(created.meetingLink).toBe(`https://meet.jit.si/${created.meetingRoom}`);
    expect(emailService.sendSessionScheduled).toHaveBeenCalledTimes(1);
  });

  it('requires location for in-person sessions', async () => {
    const futureDate = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    await expect(
      service.create('u1', {
        exchangeRequestId: 'ex-1',
        skillId: 'skill-2',
        scheduledAt: futureDate,
        duration: 60,
        mode: SessionMode.IN_PERSON,
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('forbids outsiders from generating a meeting room for another session', async () => {
    prisma.session.findUnique.mockResolvedValue({
      id: 'sess-1',
      teacherId: 'u1',
      learnerId: 'u2',
      mode: SessionMode.ONLINE,
      status: SessionStatus.SCHEDULED,
    });

    await expect(service.generateMeetingRoom('u3', 'sess-1')).rejects.toThrow(ForbiddenException);
  });
});
