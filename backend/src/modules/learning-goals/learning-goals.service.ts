import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { SkillsService } from '../skills/skills.service';
import { CreateLearningGoalDto, UpdateLearningGoalDto } from './dto';

@Injectable()
export class LearningGoalsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly skillsService: SkillsService,
  ) {}

  async getMyGoals(userId: string) {
    return this.prisma.learningGoal.findMany({
      where: { userId },
      include: {
        skill: {
          include: { category: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getMyGoalById(userId: string, id: string) {
    const goal = await this.prisma.learningGoal.findUnique({
      where: { id },
      include: {
        skill: {
          include: { category: true },
        },
      },
    });

    if (!goal) {
      throw new NotFoundException('Learning goal not found');
    }

    if (goal.userId !== userId) {
      throw new ForbiddenException('You do not have permission to access this learning goal');
    }

    return goal;
  }

  async createGoal(userId: string, dto: CreateLearningGoalDto) {
    const skill = await this.skillsService.resolveSkill(
      dto.skillId,
      dto.categoryId,
      dto.skillName,
    );

    const existing = await this.prisma.learningGoal.findUnique({
      where: {
        userId_skillId: {
          userId,
          skillId: skill.id,
        },
      },
    });

    if (existing) {
      throw new ConflictException(`You already have a learning goal for "${skill.name}"`);
    }

    return this.prisma.learningGoal.create({
      data: {
        userId,
        skillId: skill.id,
        desiredLevel: dto.desiredLevel,
        note: dto.note?.trim(),
        preferences: dto.preferences?.trim(),
      },
      include: {
        skill: {
          include: { category: true },
        },
      },
    });
  }

  async updateGoal(userId: string, id: string, dto: UpdateLearningGoalDto) {
    const existing = await this.prisma.learningGoal.findUnique({ where: { id } });

    if (!existing) {
      throw new NotFoundException('Learning goal not found');
    }

    if (existing.userId !== userId) {
      throw new ForbiddenException('You can only edit your own learning goals');
    }

    let nextSkillId = existing.skillId;
    if (dto.skillId || (dto.categoryId && dto.skillName)) {
      const resolved = await this.skillsService.resolveSkill(
        dto.skillId,
        dto.categoryId,
        dto.skillName,
      );
      if (resolved.id !== existing.skillId) {
        const duplicate = await this.prisma.learningGoal.findUnique({
          where: { userId_skillId: { userId, skillId: resolved.id } },
        });
        if (duplicate) {
          throw new ConflictException(`You already have a learning goal for "${resolved.name}"`);
        }
        nextSkillId = resolved.id;
      }
    }

    return this.prisma.learningGoal.update({
      where: { id },
      data: {
        skillId: nextSkillId,
        ...(dto.desiredLevel !== undefined ? { desiredLevel: dto.desiredLevel } : {}),
        ...(dto.note !== undefined ? { note: dto.note.trim() } : {}),
        ...(dto.preferences !== undefined ? { preferences: dto.preferences.trim() } : {}),
      },
      include: {
        skill: {
          include: { category: true },
        },
      },
    });
  }

  async deleteGoal(userId: string, id: string) {
    const existing = await this.prisma.learningGoal.findUnique({ where: { id } });

    if (!existing) {
      throw new NotFoundException('Learning goal not found');
    }

    if (existing.userId !== userId) {
      throw new ForbiddenException('You can only remove your own learning goals');
    }

    await this.prisma.learningGoal.delete({ where: { id } });
    return { message: 'Learning goal removed successfully' };
  }
}

