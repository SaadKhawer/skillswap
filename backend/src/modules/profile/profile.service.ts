import { Injectable, NotFoundException } from '@nestjs/common';
import { unlink } from 'fs/promises';
import { basename, join } from 'path';
import { PrismaService } from '../../common/prisma/prisma.service';
import { EmailService } from '../../common/email/email.service';
import { UpdateProfileDto } from './dto';

@Injectable()
export class ProfileService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly emailService: EmailService,
  ) {}

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        profile: true,
        userSkills: {
          include: { skill: { include: { category: true } } },
          orderBy: { createdAt: 'desc' },
        },
        learningGoals: {
          include: { skill: { include: { category: true } } },
          orderBy: { createdAt: 'desc' },
        },
        _count: {
          select: {
            sessionsAsTeacher: { where: { status: 'COMPLETED' } },
            sessionsAsLearner: { where: { status: 'COMPLETED' } },
            reviewsReceived: true,
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const { password, refreshToken, passwordResetToken, passwordResetExp, ...sanitized } = user;

    // Calculate profile completion & real rating aggregation
    const [completion, ratingAgg] = await Promise.all([
      Promise.resolve(this.calculateCompletion(user.profile)),
      this.prisma.review.aggregate({
        where: { targetId: userId },
        _avg: { rating: true },
        _count: { rating: true },
      }),
    ]);

    return {
      ...sanitized,
      profileCompletion: completion,
      ratingStats: {
        averageRating: ratingAgg._avg.rating ? Number(ratingAgg._avg.rating.toFixed(2)) : 0,
        totalReviews: ratingAgg._count.rating,
      },
    };
  }

  async getPublicProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId, status: 'ACTIVE' },
      include: {
        profile: true,
        userSkills: {
          include: { skill: { include: { category: true } } },
        },
        learningGoals: {
          include: { skill: { include: { category: true } } },
        },
        _count: {
          select: {
            sessionsAsTeacher: { where: { status: 'COMPLETED' } },
            sessionsAsLearner: { where: { status: 'COMPLETED' } },
            reviewsReceived: true,
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const { password, refreshToken, passwordResetToken, passwordResetExp, email, ...sanitized } = user;
    const ratingAgg = await this.prisma.review.aggregate({
      where: { targetId: userId },
      _avg: { rating: true },
      _count: { rating: true },
    });

    return {
      ...sanitized,
      ratingStats: {
        averageRating: ratingAgg._avg.rating ? Number(ratingAgg._avg.rating.toFixed(2)) : 0,
        totalReviews: ratingAgg._count.rating,
      },
    };
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { profile: true },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const updateData: any = {};
    if (dto.firstName !== undefined) updateData.firstName = dto.firstName.trim();
    if (dto.lastName !== undefined) updateData.lastName = dto.lastName.trim();
    if (dto.bio !== undefined) updateData.bio = dto.bio.trim();
    if (dto.university !== undefined) updateData.university = dto.university.trim();
    if (dto.department !== undefined) updateData.department = dto.department.trim();
    if (dto.semester !== undefined) updateData.semester = dto.semester;
    if (dto.location !== undefined) updateData.location = dto.location.trim();
    if (dto.website !== undefined) updateData.website = dto.website.trim();
    if (dto.linkedin !== undefined) updateData.linkedin = dto.linkedin.trim();
    if (dto.github !== undefined) updateData.github = dto.github.trim();
    if (dto.timezone !== undefined) updateData.timezone = dto.timezone;
    if (dto.weeklyAvailability !== undefined) {
      updateData.weeklyAvailability = dto.weeklyAvailability;
    }

    if (user.profile) {
      await this.prisma.profile.update({
        where: { userId },
        data: updateData,
      });
    } else {
      await this.prisma.profile.create({
        data: {
          ...updateData,
          firstName: updateData.firstName || '',
          lastName: updateData.lastName || '',
          userId,
        },
      });
    }

    return this.getProfile(userId);
  }

  /**
   * Remove an old locally uploaded avatar file without failing if it no longer exists.
   */
  private async deleteLocalAvatar(avatarPath?: string | null) {
    if (!avatarPath || !avatarPath.startsWith('/uploads/avatars/')) return;
    const filename = basename(avatarPath);
    if (!filename) return;
    const fullPath = join(process.cwd(), 'uploads', 'avatars', filename);
    await unlink(fullPath).catch(() => undefined);
  }

  async updateAvatar(userId: string, avatarPath: string) {
    const profile = await this.prisma.profile.findUnique({
      where: { userId },
    });

    if (!profile) {
      await this.prisma.profile.create({
        data: {
          userId,
          firstName: '',
          lastName: '',
          avatar: avatarPath,
        },
      });
      return this.getProfile(userId);
    }

    if (profile.avatar && profile.avatar !== avatarPath) {
      await this.deleteLocalAvatar(profile.avatar);
    }

    await this.prisma.profile.update({
      where: { userId },
      data: { avatar: avatarPath },
    });

    return this.getProfile(userId);
  }

  async removeAvatar(userId: string) {
    const profile = await this.prisma.profile.findUnique({
      where: { userId },
    });

    if (!profile) {
      throw new NotFoundException('Profile not found.');
    }

    await this.deleteLocalAvatar(profile.avatar);

    await this.prisma.profile.update({
      where: { userId },
      data: { avatar: null },
    });

    return this.getProfile(userId);
  }

  async updateEmailPreferences(userId: string, emailNotifications: boolean) {
    await this.prisma.user.update({
      where: { id: userId },
      data: { emailNotifications },
    });
    return { emailNotifications };
  }

  async getEmailLogs(userId: string) {
    const [logs, user] = await Promise.all([
      this.emailService.getUserEmailLogs(userId, 10),
      this.prisma.user.findUnique({
        where: { id: userId },
        select: { emailNotifications: true },
      }),
    ]);
    return {
      smtpConfigured: this.emailService.isConfigured(),
      emailNotifications: user?.emailNotifications ?? true,
      logs,
    };
  }

  private calculateCompletion(profile: any): number {
    if (!profile) return 0;

    const fields = [
      'firstName', 'lastName', 'bio', 'university',
      'department', 'semester', 'location', 'avatar',
    ];

    const filled = fields.filter(f => {
      const val = profile[f];
      return val !== null && val !== undefined && val !== '';
    }).length;

    return Math.round((filled / fields.length) * 100);
  }
}

