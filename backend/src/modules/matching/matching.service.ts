import { Injectable, NotFoundException } from '@nestjs/common';
import { SkillLevel } from '@prisma/client';
import { PrismaService } from '../../common/prisma/prisma.service';
import { MatchingQueryDto } from './dto';

const LEVEL_RANK: Record<SkillLevel, number> = {
  BEGINNER: 1,
  INTERMEDIATE: 2,
  ADVANCED: 3,
  EXPERT: 4,
};

const AVAILABILITY_TOKENS = [
  'weekday', 'weekdays', 'weekend', 'weekends',
  'morning', 'mornings', 'afternoon', 'afternoons',
  'evening', 'evenings', 'night', 'nights',
  'mon', 'monday', 'tue', 'tuesday', 'wed', 'wednesday',
  'thu', 'thursday', 'fri', 'friday', 'sat', 'saturday', 'sun', 'sunday',
  'online', 'campus', 'in-person', 'flexible', 'anytime',
];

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
export class MatchingService {
  constructor(private readonly prisma: PrismaService) {}

  private extractTokens(texts: (string | null | undefined)[]): Set<string> {
    const tokens = new Set<string>();
    for (const text of texts) {
      if (!text) continue;
      const lower = text.toLowerCase();
      for (const token of AVAILABILITY_TOKENS) {
        if (lower.includes(token)) {
          tokens.add(token.replace(/s$/, ''));
        }
      }
    }
    return tokens;
  }

  private computeMatch(me: any, other: any) {
    // 1. Skills other can teach that I want to learn
    const myGoalMap = new Map<string, any>(
      me.learningGoals.map((g: any) => [g.skillId, g]),
    );
    const otherGoalMap = new Map<string, any>(
      other.learningGoals.map((g: any) => [g.skillId, g]),
    );

    const theyCanTeachYou: any[] = [];
    for (const us of other.userSkills) {
      const goal = myGoalMap.get(us.skillId);
      if (goal) {
        theyCanTeachYou.push({
          skill: us.skill,
          teacherLevel: us.level,
          desiredLevel: goal.desiredLevel,
          availability: us.availability,
          yearsOfExp: us.yearsOfExp,
        });
      }
    }

    // 2. Skills I can teach that other wants to learn
    const youCanTeachThem: any[] = [];
    for (const us of me.userSkills) {
      const goal = otherGoalMap.get(us.skillId);
      if (goal) {
        youCanTeachThem.push({
          skill: us.skill,
          yourLevel: us.level,
          theirDesiredLevel: goal.desiredLevel,
          availability: us.availability,
        });
      }
    }

    const isReciprocal = theyCanTeachYou.length > 0 && youCanTeachThem.length > 0;

    // Category-level fallback checks
    const myGoalCategories = new Set(me.learningGoals.map((g: any) => g.skill.categoryId));
    const otherTeachCategories = new Set(other.userSkills.map((us: any) => us.skill.categoryId));
    const myTeachCategories = new Set(me.userSkills.map((us: any) => us.skill.categoryId));
    const otherGoalCategories = new Set(other.learningGoals.map((g: any) => g.skill.categoryId));

    const categoryTheyTeach = [...myGoalCategories].some((c) => otherTeachCategories.has(c));
    const categoryYouTeach = [...otherGoalCategories].some((c) => myTeachCategories.has(c));

    // If zero direct or category overlap, not a match
    if (
      theyCanTeachYou.length === 0 &&
      youCanTeachThem.length === 0 &&
      !categoryTheyTeach &&
      !categoryYouTeach
    ) {
      return null;
    }

    // Scoring (out of 100):
    // A) They can teach you (max 35)
    let theyTeachYouScore = 0;
    if (theyCanTeachYou.length > 0) {
      theyTeachYouScore = Math.min(35, 25 + (theyCanTeachYou.length - 1) * 5);
    } else if (categoryTheyTeach) {
      theyTeachYouScore = 10;
    }

    // B) You can teach them (max 35)
    let youTeachThemScore = 0;
    if (youCanTeachThem.length > 0) {
      youTeachThemScore = Math.min(35, 25 + (youCanTeachThem.length - 1) * 5);
    } else if (categoryYouTeach) {
      youTeachThemScore = 10;
    }

    // C) Proficiency alignment (max 15)
    let proficiencyScore = 0;
    const allMatchedPairs = [
      ...theyCanTeachYou.map((m) => ({
        teacher: LEVEL_RANK[m.teacherLevel as SkillLevel],
        learner: LEVEL_RANK[m.desiredLevel as SkillLevel],
      })),
      ...youCanTeachThem.map((m) => ({
        teacher: LEVEL_RANK[m.yourLevel as SkillLevel],
        learner: LEVEL_RANK[m.theirDesiredLevel as SkillLevel],
      })),
    ];

    if (allMatchedPairs.length > 0) {
      const pairScores = allMatchedPairs.map((pair) => {
        if (pair.teacher >= pair.learner) return 15;
        if (pair.teacher === pair.learner - 1) return 8;
        return 4;
      });
      proficiencyScore = Math.round(
        pairScores.reduce((sum, s) => sum + s, 0) / pairScores.length,
      );
    }

    // D) Category & campus synergy (max 5)
    let categoryScore = 0;
    if (categoryTheyTeach && categoryYouTeach) {
      categoryScore += 3;
    } else if (categoryTheyTeach || categoryYouTeach) {
      categoryScore += 2;
    }
    if (
      me.profile?.university &&
      other.profile?.university &&
      me.profile.university.toLowerCase() === other.profile.university.toLowerCase()
    ) {
      categoryScore += 2;
    }
    categoryScore = Math.min(5, categoryScore);

    // E) Availability & schedule compatibility (max 10)
    let availabilityScore = 3; // neutral default if unspecified
    const myAvailTokens = this.extractTokens([
      ...me.userSkills.map((s: any) => s.availability),
      ...me.learningGoals.map((g: any) => g.preferences),
    ]);
    const otherAvailTokens = this.extractTokens([
      ...other.userSkills.map((s: any) => s.availability),
      ...other.learningGoals.map((g: any) => g.preferences),
    ]);

    const sharedTokens = [...myAvailTokens].filter((t) => otherAvailTokens.has(t));
    if (sharedTokens.length > 0) {
      availabilityScore = 10;
    } else if (
      me.profile?.timezone &&
      other.profile?.timezone &&
      me.profile.timezone === other.profile.timezone
    ) {
      availabilityScore = 6;
    }

    const matchScore = Math.min(
      100,
      theyTeachYouScore + youTeachThemScore + proficiencyScore + categoryScore + availabilityScore,
    );

    // Build human-readable reasons
    const reasons: string[] = [];
    if (isReciprocal) {
      reasons.push('Reciprocal skill exchange');
    } else if (theyCanTeachYou.length > 0) {
      reasons.push('One-way learning match');
    }
    for (const m of theyCanTeachYou.slice(0, 2)) {
      reasons.push(`Teaches ${m.skill.name} (${m.teacherLevel.toLowerCase()})`);
    }
    for (const m of youCanTeachThem.slice(0, 2)) {
      reasons.push(`Wants to learn ${m.skill.name}`);
    }
    if (sharedTokens.length > 0) {
      reasons.push(`Compatible availability (${sharedTokens.slice(0, 2).join(', ')})`);
    }
    if (
      me.profile?.university &&
      other.profile?.university &&
      me.profile.university.toLowerCase() === other.profile.university.toLowerCase()
    ) {
      reasons.push(`Same university (${other.profile.university})`);
    }

    return {
      student: other,
      matchScore,
      isReciprocal,
      scoreBreakdown: {
        theyTeachYouScore,
        youTeachThemScore,
        proficiencyScore,
        categoryScore,
        availabilityScore,
      },
      theyCanTeachYou,
      youCanTeachThem,
      reasons,
    };
  }

  private async getUserForMatching(userId: string) {
    return this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        role: true,
        status: true,
        createdAt: true,
        profile: { select: PUBLIC_PROFILE_SELECT },
        userSkills: {
          include: { skill: { include: { category: true } } },
        },
        learningGoals: {
          include: { skill: { include: { category: true } } },
        },
      },
    });
  }

  async getRecommendations(currentUserId: string, query: MatchingQueryDto) {
    const me = await this.getUserForMatching(currentUserId);
    if (!me) {
      throw new NotFoundException('Authenticated user not found');
    }

    // If the user has neither skills nor learning goals, no matches can be computed
    if (me.userSkills.length === 0 && me.learningGoals.length === 0) {
      return {
        data: [],
        total: 0,
        page: query.page ?? 1,
        limit: query.limit ?? 12,
        totalPages: 1,
        hasUserSetup: false,
      };
    }

    const candidates = await this.prisma.user.findMany({
      where: {
        id: { not: currentUserId },
        status: 'ACTIVE',
        OR: [
          { userSkills: { some: {} } },
          { learningGoals: { some: {} } },
        ],
      },
      select: {
        id: true,
        role: true,
        status: true,
        createdAt: true,
        profile: { select: PUBLIC_PROFILE_SELECT },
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

    let matches = candidates
      .map((candidate) => this.computeMatch(me, candidate))
      .filter((m): m is NonNullable<typeof m> => m !== null);

    if (query.type === 'reciprocal') {
      matches = matches.filter((m) => m.isReciprocal);
    } else if (query.type === 'one-way') {
      matches = matches.filter((m) => !m.isReciprocal);
    }

    if (query.minScore && query.minScore > 0) {
      matches = matches.filter((m) => m.matchScore >= query.minScore!);
    }

    // Sort: reciprocal first, then highest score
    matches.sort((a, b) => {
      if (a.isReciprocal !== b.isReciprocal) return a.isReciprocal ? -1 : 1;
      return b.matchScore - a.matchScore;
    });

    const page = query.page ?? 1;
    const limit = query.limit ?? 12;
    const total = matches.length;
    const totalPages = Math.ceil(total / limit) || 1;
    const paged = matches.slice((page - 1) * limit, page * limit);

    return {
      data: paged,
      total,
      page,
      limit,
      totalPages,
      hasUserSetup: true,
    };
  }

  async getMatchDetail(currentUserId: string, studentId: string) {
    const [me, other] = await Promise.all([
      this.getUserForMatching(currentUserId),
      this.prisma.user.findUnique({
        where: { id: studentId, status: 'ACTIVE' },
        select: {
          id: true,
          role: true,
          status: true,
          createdAt: true,
          profile: { select: PUBLIC_PROFILE_SELECT },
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
      }),
    ]);

    if (!me) {
      throw new NotFoundException('Authenticated user not found');
    }
    if (!other) {
      throw new NotFoundException('Student not found');
    }

    const ratingAgg = await this.prisma.review.aggregate({
      where: { targetId: studentId },
      _avg: { rating: true },
      _count: { rating: true },
    });

    const otherWithRating = {
      ...other,
      ratingStats: {
        averageRating: ratingAgg._avg.rating ? Number(ratingAgg._avg.rating.toFixed(2)) : 0,
        totalReviews: ratingAgg._count.rating,
      },
    };

    const match = this.computeMatch(me, otherWithRating);
    if (match) {
      return match;
    }

    // Even if there is 0 direct/category overlap, return a valid 0% match detail view
    return {
      student: otherWithRating,
      matchScore: 0,
      isReciprocal: false,
      scoreBreakdown: {
        theyTeachYouScore: 0,
        youTeachThemScore: 0,
        proficiencyScore: 0,
        categoryScore: 0,
        availabilityScore: 0,
      },
      theyCanTeachYou: [],
      youCanTeachThem: [],
      reasons: [],
    };
  }
}

