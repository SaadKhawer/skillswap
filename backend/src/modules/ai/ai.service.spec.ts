import { ForbiddenException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AiService } from './ai.service';

describe('AiService', () => {
  let service: AiService;
  let prisma: any;
  let config: jest.Mocked<ConfigService>;

  beforeEach(() => {
    prisma = {
      executeInTransaction: jest.fn((cb: any) => cb(prisma)),
      aiSuggestion: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        deleteMany: jest.fn(),
        createMany: jest.fn(),
        update: jest.fn(),
      },
      user: { findUnique: jest.fn() },
      userSkill: { findMany: jest.fn() },
      learningGoal: { findMany: jest.fn() },
      skill: { findMany: jest.fn() },
      skillCategory: { findMany: jest.fn() },
    };
    config = {
      get: jest.fn(() => undefined),
    } as any;

    service = new AiService(prisma, config);
  });

  it('generates catalog fallback suggestions and persists them when GEMINI_API_KEY is unset', async () => {
    prisma.user.findUnique.mockResolvedValue({ id: 'u1', profile: { university: 'NUST' } });
    prisma.userSkill.findMany.mockResolvedValue([]);
    prisma.learningGoal.findMany.mockResolvedValue([]);
    prisma.skill.findMany.mockResolvedValue([]);
    prisma.skillCategory.findMany.mockResolvedValue([]);
    prisma.aiSuggestion.findMany = jest
      .fn()
      .mockResolvedValueOnce([]) // getSuggestions check
      .mockResolvedValueOnce([]) // dismissedRows check
      .mockResolvedValueOnce([
        {
          id: 'sug-1',
          userId: 'u1',
          skillName: 'Python Programming',
          category: 'Programming',
          type: 'LEARN',
          reason: 'Active catalog pick',
          source: 'CATALOG',
          dismissed: false,
          createdAt: new Date(),
        },
      ]);

    const res = await service.getSuggestions('u1');
    expect(res.source).toBe('CATALOG');
    expect(res.configured).toBe(false);
    expect(prisma.aiSuggestion.createMany).toHaveBeenCalledTimes(1);
    expect(res.suggestions).toHaveLength(1);
  });

  it('forbids dismissing another student suggestion', async () => {
    prisma.aiSuggestion.findUnique.mockResolvedValue({
      id: 'sug-1',
      userId: 'other-user',
    });

    await expect(service.dismissSuggestion('u1', 'sug-1')).rejects.toThrow(ForbiddenException);
  });
});
