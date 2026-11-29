import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../common/prisma/prisma.service';
import { ExploreQueryDto } from './dto';

const PUBLIC_PROFILE_SELECT = {
  id: true,
  firstName: true,
  lastName: true,
  avatar: true,
  bio: true,
  university: true,
  department: true,
  semester: true,
  location: true,
  website: true,
  linkedin: true,
  github: true,
  timezone: true,
};

@Injectable()
export class ExploreService {
  constructor(private readonly prisma: PrismaService) {}

  async exploreSkills(query: ExploreQueryDto, currentUserId?: string) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 12;
    const skip = (page - 1) * limit;

    const search = query.search?.trim();
    const university = query.university?.trim();
    const location = query.location?.trim();

    const userWhere: Prisma.UserWhereInput = {
      status: 'ACTIVE',
      ...(currentUserId ? { id: { not: currentUserId } } : {}),
      ...(university || location
        ? {
            profile: {
              ...(university ? { university: { contains: university, mode: 'insensitive' } } : {}),
              ...(location ? { location: { contains: location, mode: 'insensitive' } } : {}),
            },
          }
        : {}),
    };

    const where: Prisma.UserSkillWhereInput = {
      user: userWhere,
      ...(query.level ? { level: query.level } : {}),
      ...(query.categoryId ? { skill: { categoryId: query.categoryId } } : {}),
      ...(search
        ? {
            OR: [
              { skill: { name: { contains: search, mode: 'insensitive' } } },
              { description: { contains: search, mode: 'insensitive' } },
              {
                user: {
                  profile: {
                    OR: [
                      { firstName: { contains: search, mode: 'insensitive' } },
                      { lastName: { contains: search, mode: 'insensitive' } },
                      { university: { contains: search, mode: 'insensitive' } },
                    ],
                  },
                },
              },
            ],
          }
        : {}),
    };

    let orderBy: Prisma.UserSkillOrderByWithRelationInput = { createdAt: 'desc' };
    if (query.sortBy === 'name') {
      orderBy = { skill: { name: 'asc' } };
    } else if (query.sortBy === 'level') {
      orderBy = { level: 'desc' };
    }

    const [data, total] = await Promise.all([
      this.prisma.userSkill.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: {
          skill: { include: { category: true } },
          user: {
            select: {
              id: true,
              role: true,
              createdAt: true,
              profile: { select: PUBLIC_PROFILE_SELECT },
              learningGoals: {
                include: { skill: { include: { category: true } } },
                take: 4,
              },
            },
          },
        },
      }),
      this.prisma.userSkill.count({ where }),
    ]);

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    };
  }

  async exploreStudents(query: ExploreQueryDto, currentUserId?: string) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 12;
    const skip = (page - 1) * limit;

    const search = query.search?.trim();
    const university = query.university?.trim();
    const location = query.location?.trim();

    const where: Prisma.UserWhereInput = {
      status: 'ACTIVE',
      ...(currentUserId ? { id: { not: currentUserId } } : {}),
      ...(university || location
        ? {
            profile: {
              ...(university ? { university: { contains: university, mode: 'insensitive' } } : {}),
              ...(location ? { location: { contains: location, mode: 'insensitive' } } : {}),
            },
          }
        : {}),
      ...(query.categoryId || query.level
        ? {
            userSkills: {
              some: {
                ...(query.level ? { level: query.level } : {}),
                ...(query.categoryId ? { skill: { categoryId: query.categoryId } } : {}),
              },
            },
          }
        : {}),
      ...(search
        ? {
            OR: [
              {
                profile: {
                  OR: [
                    { firstName: { contains: search, mode: 'insensitive' } },
                    { lastName: { contains: search, mode: 'insensitive' } },
                    { university: { contains: search, mode: 'insensitive' } },
                    { department: { contains: search, mode: 'insensitive' } },
                    { bio: { contains: search, mode: 'insensitive' } },
                  ],
                },
              },
              {
                userSkills: {
                  some: {
                    skill: { name: { contains: search, mode: 'insensitive' } },
                  },
                },
              },
              {
                learningGoals: {
                  some: {
                    skill: { name: { contains: search, mode: 'insensitive' } },
                  },
                },
              },
            ],
          }
        : {}),
    };

    let orderBy: Prisma.UserOrderByWithRelationInput = { createdAt: 'desc' };
    if (query.sortBy === 'name') {
      orderBy = { profile: { firstName: 'asc' } };
    }

    const [data, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        select: {
          id: true,
          role: true,
          status: true,
          createdAt: true,
          profile: { select: PUBLIC_PROFILE_SELECT },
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

  async getStudentPublicDetail(studentId: string) {
    const student = await this.prisma.user.findUnique({
      where: { id: studentId, status: 'ACTIVE' },
      select: {
        id: true,
        role: true,
        status: true,
        createdAt: true,
        profile: { select: PUBLIC_PROFILE_SELECT },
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

    if (!student) {
      throw new NotFoundException('Student not found');
    }

    return student;
  }
}

