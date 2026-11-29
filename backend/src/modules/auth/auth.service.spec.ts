import { ConflictException, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let prisma: any;
  let jwtService: jest.Mocked<JwtService>;
  let configService: jest.Mocked<ConfigService>;
  let emailService: any;

  beforeEach(() => {
    prisma = {
      user: {
        findUnique: jest.fn(),
        findMany: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
    };
    jwtService = {
      signAsync: jest.fn().mockResolvedValue('signed-jwt-token'),
      verify: jest.fn(),
    } as any;
    configService = {
      get: jest.fn((key: string) => {
        if (key === 'JWT_SECRET') return 'test-secret';
        if (key === 'JWT_REFRESH_SECRET') return 'test-refresh-secret';
        return '15m';
      }),
    } as any;
    emailService = {
      sendPasswordReset: jest.fn(),
    };

    service = new AuthService(prisma, jwtService, configService, emailService);
  });

  it('throws ConflictException when registering an already existing email', async () => {
    prisma.user.findUnique.mockResolvedValue({ id: 'u1', email: 'test@uni.edu' });

    await expect(
      service.register({
        email: 'Test@Uni.edu',
        password: 'Password123!',
        firstName: 'Ali',
        lastName: 'Khan',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('hashes password and sanitizes sensitive fields on registration', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    prisma.user.create.mockImplementation(async ({ data }: any) => ({
      id: 'u1',
      email: data.email,
      password: data.password,
      refreshToken: null,
      passwordResetToken: null,
      passwordResetExp: null,
      role: 'STUDENT',
      status: 'ACTIVE',
      profile: { firstName: 'Ali', lastName: 'Khan' },
    }));
    prisma.user.update.mockResolvedValue({});

    const result = await service.register({
      email: 'Ali@Uni.edu',
      password: 'Password123!',
      firstName: 'Ali',
      lastName: 'Khan',
    });

    const createCall = prisma.user.create.mock.calls[0][0];
    expect(createCall.data.email).toBe('ali@uni.edu');
    expect(createCall.data.password).not.toBe('Password123!');
    expect(await bcrypt.compare('Password123!', createCall.data.password)).toBe(true);
    expect((result.user as any).password).toBeUndefined();
    expect((result.user as any).refreshToken).toBeUndefined();
    expect(result.accessToken).toBe('signed-jwt-token');
  });

  it('rejects login when user is suspended', async () => {
    const hashedPassword = await bcrypt.hash('Password123!', 10);
    prisma.user.findUnique.mockResolvedValue({
      id: 'u2',
      email: 'blocked@uni.edu',
      password: hashedPassword,
      status: 'SUSPENDED',
      role: 'STUDENT',
    });

    await expect(
      service.login({ email: 'blocked@uni.edu', password: 'Password123!' }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('rejects changePassword when current password is wrong', async () => {
    const hashedPassword = await bcrypt.hash('CurrentPass1!', 10);
    prisma.user.findUnique.mockResolvedValue({
      id: 'u1',
      email: 'ali@uni.edu',
      password: hashedPassword,
      role: 'STUDENT',
    });

    await expect(
      service.changePassword('u1', {
        currentPassword: 'WrongPassword!',
        newPassword: 'NewPassword123!',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('updates hashed password and rotates refresh token on changePassword', async () => {
    const hashedPassword = await bcrypt.hash('CurrentPass1!', 10);
    prisma.user.findUnique.mockResolvedValue({
      id: 'u1',
      email: 'ali@uni.edu',
      password: hashedPassword,
      role: 'STUDENT',
    });
    prisma.user.update.mockResolvedValue({});

    const res = await service.changePassword('u1', {
      currentPassword: 'CurrentPass1!',
      newPassword: 'NewPassword123!',
    });

    expect(res.message).toBe('Password updated successfully');
    expect(res.accessToken).toBe('signed-jwt-token');
    const updatedPassword = prisma.user.update.mock.calls[0][0].data.password;
    expect(await bcrypt.compare('NewPassword123!', updatedPassword)).toBe(true);
  });

  it('returns generic message on forgotPassword even when email is unknown', async () => {
    prisma.user.findUnique.mockResolvedValue(null);

    const res = await service.forgotPassword('missing@uni.edu');
    expect(res.message).toContain('If an account with that email exists');
    expect(prisma.user.update).not.toHaveBeenCalled();
  });
});
