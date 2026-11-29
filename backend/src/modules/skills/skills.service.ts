import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { CreateUserSkillDto, UpdateUserSkillDto } from './dto';

@Injectable()
export class SkillsService {
  constructor(private readonly prisma: PrismaService) {}

  private toSlug(value: string): string {
    return value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  /**
   * Resolves an existing skill by ID, or finds/creates one under an existing category.
   */
  async resolveSkill(skillId?: string, categoryId?: string, skillName?: string) {
    if (skillId) {
      const skill = await this.prisma.skill.findUnique({
        where: { id: skillId },
        include: { category: true },
      });
      if (!skill) {
        throw new NotFoundException('Selected skill not found');
      }
      return skill;
    }

    if (!categoryId || !skillName?.trim()) {
      throw new BadRequestException('Provide either skillId or both categoryId and skillName');
    }

    const category = await this.prisma.skillCategory.findUnique({
      where: { id: categoryId },
    });
    if (!category) {
      throw new NotFoundException('Selected skill category not found');
    }

    const cleanName = skillName.trim();
    const existing = await this.prisma.skill.findFirst({
      where: {
        categoryId,
        name: { equals: cleanName, mode: 'insensitive' },
      },
      include: { category: true },
    });

    if (existing) {
      return existing;
    }

    const baseSlug = this.toSlug(cleanName);
    let slug = baseSlug;
    const slugConflict = await this.prisma.skill.findUnique({ where: { slug } });
    if (slugConflict) {
      slug = `${baseSlug}-${this.toSlug(category.slug)}`;
    }

    return this.prisma.skill.create({
      data: {
        name: cleanName,
        slug,
        categoryId,
      },
      include: { category: true },
    });
  }

  async findAllSkills(search?: string, categoryId?: string) {
    return this.prisma.skill.findMany({
      where: {
        ...(categoryId ? { categoryId } : {}),
        ...(search?.trim()
          ? {
              OR: [
                { name: { contains: search.trim(), mode: 'insensitive' } },
                { description: { contains: search.trim(), mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      include: {
        category: true,
        _count: {
          select: { userSkills: true, learningGoals: true },
        },
      },
      orderBy: { name: 'asc' },
    });
  }

  async findSkillById(id: string) {
    const skill = await this.prisma.skill.findUnique({
      where: { id },
      include: {
        category: true,
        userSkills: {
          include: {
            user: {
              select: {
                id: true,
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
          orderBy: { createdAt: 'desc' },
        },
        learningGoals: {
          include: {
            user: {
              select: {
                id: true,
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
          orderBy: { createdAt: 'desc' },
        },
        _count: {
          select: { userSkills: true, learningGoals: true },
        },
      },
    });

    if (!skill) {
      throw new NotFoundException('Skill not found');
    }

    return skill;
  }

  async getMyUserSkills(userId: string) {
    return this.prisma.userSkill.findMany({
      where: { userId },
      include: {
        skill: {
          include: { category: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getMyUserSkillById(userId: string, id: string) {
    const userSkill = await this.prisma.userSkill.findUnique({
      where: { id },
      include: {
        skill: {
          include: { category: true },
        },
      },
    });

    if (!userSkill) {
      throw new NotFoundException('Teaching skill not found');
    }

    if (userSkill.userId !== userId) {
      throw new ForbiddenException('You do not have permission to access this skill');
    }

    return userSkill;
  }

  async createUserSkill(userId: string, dto: CreateUserSkillDto) {
    const skill = await this.resolveSkill(dto.skillId, dto.categoryId, dto.skillName);

    const existing = await this.prisma.userSkill.findUnique({
      where: {
        userId_skillId: {
          userId,
          skillId: skill.id,
        },
      },
    });

    if (existing) {
      throw new ConflictException(`You have already added "${skill.name}" to your teaching skills`);
    }

    return this.prisma.userSkill.create({
      data: {
        userId,
        skillId: skill.id,
        level: dto.level,
        description: dto.description?.trim(),
        yearsOfExp: dto.yearsOfExp,
        availability: dto.availability?.trim(),
      },
      include: {
        skill: {
          include: { category: true },
        },
      },
    });
  }

  async updateUserSkill(userId: string, id: string, dto: UpdateUserSkillDto) {
    const existing = await this.prisma.userSkill.findUnique({ where: { id } });

    if (!existing) {
      throw new NotFoundException('Teaching skill not found');
    }

    if (existing.userId !== userId) {
      throw new ForbiddenException('You can only edit your own teaching skills');
    }

    let nextSkillId = existing.skillId;
    if (dto.skillId || (dto.categoryId && dto.skillName)) {
      const resolved = await this.resolveSkill(dto.skillId, dto.categoryId, dto.skillName);
      if (resolved.id !== existing.skillId) {
        const duplicate = await this.prisma.userSkill.findUnique({
          where: { userId_skillId: { userId, skillId: resolved.id } },
        });
        if (duplicate) {
          throw new ConflictException(`You have already added "${resolved.name}" to your teaching skills`);
        }
        nextSkillId = resolved.id;
      }
    }

    return this.prisma.userSkill.update({
      where: { id },
      data: {
        skillId: nextSkillId,
        ...(dto.level !== undefined ? { level: dto.level } : {}),
        ...(dto.description !== undefined ? { description: dto.description.trim() } : {}),
        ...(dto.yearsOfExp !== undefined ? { yearsOfExp: dto.yearsOfExp } : {}),
        ...(dto.availability !== undefined ? { availability: dto.availability.trim() } : {}),
      },
      include: {
        skill: {
          include: { category: true },
        },
      },
    });
  }

  async deleteUserSkill(userId: string, id: string) {
    const existing = await this.prisma.userSkill.findUnique({ where: { id } });

    if (!existing) {
      throw new NotFoundException('Teaching skill not found');
    }

    if (existing.userId !== userId) {
      throw new ForbiddenException('You can only remove your own teaching skills');
    }

    await this.prisma.userSkill.delete({ where: { id } });
    return { message: 'Teaching skill removed successfully' };
  }
}

