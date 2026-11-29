import { BadRequestException } from '@nestjs/common';
import { UserRole, UserStatus } from '@prisma/client';
import { AdminService } from './admin.service';

describe('AdminService', () => {
  let service: AdminService;
  let prisma: any;
  let notificationsService: any;
  let messagingGateway: any;
  let categoriesService: any;

  beforeEach(() => {
    prisma = {
      executeInTransaction: jest.fn((cb: any) => cb(prisma)),
      user: {
        findUnique: jest.fn(),
        count: jest.fn(),
        update: jest.fn(),
      },
      notification: { create: jest.fn() },
      adminAuditLog: { create: jest.fn() },
    };
    notificationsService = { create: jest.fn(), emitExisting: jest.fn() };
    messagingGateway = { disconnectUser: jest.fn() };
    categoriesService = {};

    service = new AdminService(prisma, notificationsService, messagingGateway, categoriesService);
  });

  it('prevents an administrator from blocking their own account', async () => {
    await expect(
      service.blockUser('admin-1', 'admin-1', { reason: 'Testing' }),
    ).rejects.toThrow(BadRequestException);
  });

  it('prevents blocking the last remaining active administrator', async () => {
    prisma.user.findUnique.mockResolvedValue({
      id: 'admin-2',
      role: UserRole.ADMIN,
      status: UserStatus.ACTIVE,
      email: 'admin2@skillswap.edu',
    });
    prisma.user.count.mockResolvedValue(1);

    await expect(
      service.blockUser('admin-1', 'admin-2', { reason: 'Testing' }),
    ).rejects.toThrow(BadRequestException);
  });

  it('revokes refresh token, disconnects socket, and logs audit entry when blocking a student', async () => {
    prisma.user.findUnique.mockResolvedValue({
      id: 'student-1',
      role: UserRole.STUDENT,
      status: UserStatus.ACTIVE,
      email: 'student@skillswap.edu',
    });
    prisma.user.update.mockResolvedValue({
      id: 'student-1',
      email: 'student@skillswap.edu',
      role: UserRole.STUDENT,
      status: UserStatus.SUSPENDED,
    });
    prisma.notification.create.mockResolvedValue({});
    prisma.adminAuditLog.create.mockResolvedValue({});

    const result = await service.blockUser('admin-1', 'student-1', { reason: 'Policy violation' });

    expect(result.status).toBe(UserStatus.SUSPENDED);
    expect(prisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: UserStatus.SUSPENDED, refreshToken: null }),
      }),
    );
    expect(messagingGateway.disconnectUser).toHaveBeenCalledWith('student-1');
    expect(prisma.adminAuditLog.create).toHaveBeenCalled();
  });
});
