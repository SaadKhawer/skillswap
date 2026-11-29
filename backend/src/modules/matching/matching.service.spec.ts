import { SkillLevel } from '@prisma/client';
import { MatchingService } from './matching.service';

describe('MatchingService', () => {
  let service: MatchingService;
  let prisma: any;

  beforeEach(() => {
    prisma = {
      user: {
        findUnique: jest.fn(),
        findMany: jest.fn(),
      },
    };
    service = new MatchingService(prisma);
  });

  it('returns empty setup notice when user has no skills or learning goals', async () => {
    prisma.user.findUnique.mockResolvedValue({
      id: 'u1',
      userSkills: [],
      learningGoals: [],
      profile: {},
    });

    const result = await service.getRecommendations('u1', {});
    expect(result.data).toEqual([]);
    expect(result.total).toBe(0);
    expect(result.hasUserSetup).toBe(false);
    expect(prisma.user.findMany).not.toHaveBeenCalled();
  });

  it('ranks reciprocal same-university compatible-availability student above unrelated candidate', async () => {
    const reactSkill = { id: 's-react', name: 'React', categoryId: 'cat-dev', category: { id: 'cat-dev', name: 'Web Dev' } };
    const figmaSkill = { id: 's-figma', name: 'Figma', categoryId: 'cat-design', category: { id: 'cat-design', name: 'Design' } };
    const sqlSkill = { id: 's-sql', name: 'SQL', categoryId: 'cat-data', category: { id: 'cat-data', name: 'Data' } };

    prisma.user.findUnique.mockResolvedValue({
      id: 'me',
      profile: { university: 'FAST NUCES', timezone: 'Asia/Karachi' },
      userSkills: [
        { skillId: 's-react', skill: reactSkill, level: SkillLevel.EXPERT, availability: 'Weekends & evenings' },
      ],
      learningGoals: [
        { skillId: 's-figma', skill: figmaSkill, desiredLevel: SkillLevel.INTERMEDIATE, preferences: 'Weekend sessions' },
      ],
    });

    prisma.user.findMany.mockResolvedValue([
      {
        id: 'unrelated',
        profile: { firstName: 'Other', lastName: 'Student', university: 'MIT' },
        userSkills: [{ skillId: 's-sql', skill: sqlSkill, level: SkillLevel.BEGINNER, availability: 'Mornings' }],
        learningGoals: [],
      },
      {
        id: 'partner',
        profile: { firstName: 'Sara', lastName: 'Ahmed', university: 'FAST NUCES', timezone: 'Asia/Karachi' },
        userSkills: [{ skillId: 's-figma', skill: figmaSkill, level: SkillLevel.ADVANCED, availability: 'Weekends online' }],
        learningGoals: [{ skillId: 's-react', skill: reactSkill, desiredLevel: SkillLevel.ADVANCED, preferences: 'Evenings' }],
      },
    ]);

    const result = await service.getRecommendations('me', { page: 1, limit: 10 });
    expect(result.total).toBe(1);
    expect(result.data[0].student.id).toBe('partner');
    expect(result.data[0].isReciprocal).toBe(true);
    expect(result.data[0].matchScore).toBeGreaterThanOrEqual(70);
    expect(result.data[0].reasons).toContain('Reciprocal skill exchange');
  });
});
