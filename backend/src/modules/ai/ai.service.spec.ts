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
      session: { findUnique: jest.fn() },
      sessionStudyGuide: {
        findUnique: jest.fn(),
        upsert: jest.fn(),
        update: jest.fn(),
      },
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

  it('generates fallback study guide & grades quiz submission accurately', async () => {
    prisma.session.findUnique.mockResolvedValue({
      id: 'sess-1',
      teacherId: 'u1',
      learnerId: 'u2',
      duration: 60,
      notes: 'Covered React hooks',
      collaborativeNotes: 'const [x, setX] = useState(0);',
      skill: { id: 'sk-1', name: 'React', category: { name: 'Programming' } },
    });
    prisma.sessionStudyGuide.upsert.mockImplementation(async ({ create }: any) => ({
      id: 'sg-1',
      ...create,
    }));

    const generated = await service.generateSessionStudyGuide('u2', 'sess-1');
    expect(generated.studyGuide.source).toBe('FALLBACK');
    expect(generated.studyGuide.quizQuestions).toHaveLength(5);

    prisma.sessionStudyGuide.findUnique.mockResolvedValue(generated.studyGuide);
    prisma.sessionStudyGuide.update.mockImplementation(async ({ data }: any) => ({
      ...generated.studyGuide,
      ...data,
    }));

    // Fallback correctIndex order is [0, 1, 1, 0, 1] -> 5/5 = 100%
    const graded = await service.submitSessionQuiz('u2', 'sess-1', [0, 1, 1, 0, 1]);
    expect(graded.score).toBe(100);
    expect(graded.correctCount).toBe(5);
  });
});
