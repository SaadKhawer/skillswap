import { Injectable, Logger, NotFoundException, ForbiddenException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AiSuggestionType } from '@prisma/client';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { PrismaService } from '../../common/prisma/prisma.service';

interface ParsedSuggestion {
  skillName: string;
  category: string;
  type: AiSuggestionType;
  reason: string;
}

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  private genAI: GoogleGenerativeAI | null = null;
  private readonly modelName: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {
    const apiKey = this.config.get<string>('GEMINI_API_KEY')?.trim();
    this.modelName = this.config.get<string>('GEMINI_MODEL')?.trim() || 'gemini-2.5-flash';

    if (apiKey) {
      this.genAI = new GoogleGenerativeAI(apiKey);
      this.logger.log(`Gemini AI initialized (model: ${this.modelName})`);
    } else {
      this.logger.warn(
        'GEMINI_API_KEY not set — AI suggestions will use catalog recommendations until a key is configured.',
      );
    }
  }

  async getSuggestions(userId: string) {
    const existing = await this.prisma.aiSuggestion.findMany({
      where: { userId, dismissed: false },
      orderBy: { createdAt: 'desc' },
    });

    if (existing.length > 0) {
      const source = (existing[0].source as 'GEMINI' | 'CATALOG') || 'CATALOG';
      return {
        suggestions: existing,
        source,
        configured: this.genAI !== null,
        summary:
          source === 'GEMINI'
            ? 'Personalized by Gemini AI based on your skills, goals, and academic profile.'
            : 'Recommended from the SkillSwap catalog based on skills you have not added yet.',
        generatedAt: existing[0].createdAt.toISOString(),
      };
    }

    return this.refreshSuggestions(userId);
  }

  async refreshSuggestions(userId: string) {
    const [user, userSkills, learningGoals, dismissedRows, catalogSkills, categories] =
      await Promise.all([
        this.prisma.user.findUnique({
          where: { id: userId },
          include: { profile: true },
        }),
        this.prisma.userSkill.findMany({
          where: { userId },
          include: { skill: { include: { category: true } } },
        }),
        this.prisma.learningGoal.findMany({
          where: { userId },
          include: { skill: { include: { category: true } } },
        }),
        this.prisma.aiSuggestion.findMany({
          where: { userId, dismissed: true },
          select: { skillName: true },
        }),
        this.prisma.skill.findMany({
          include: {
            category: true,
            _count: { select: { userSkills: true, learningGoals: true } },
          },
          take: 50,
        }),
        this.prisma.skillCategory.findMany({
          orderBy: { sortOrder: 'asc' },
        }),
      ]);

    const teaches = userSkills.map((us) => us.skill.name);
    const wants = learningGoals.map((lg) => lg.skill.name);
    const excludedNames = new Set(
      [...teaches, ...wants, ...dismissedRows.map((d) => d.skillName)].map((s) =>
        s.toLowerCase(),
      ),
    );
    const categoryNames = categories.map((c) => c.name);

    let generated: ParsedSuggestion[] = [];
    let source: 'GEMINI' | 'CATALOG' = 'CATALOG';

    if (this.genAI) {
      try {
        generated = await this.callGemini({
          university: user?.profile?.university,
          department: user?.profile?.department,
          bio: user?.profile?.bio,
          teaches,
          wants,
          excluded: Array.from(excludedNames),
          categoryNames,
        });
        if (generated.length > 0) {
          source = 'GEMINI';
        }
      } catch (err) {
        this.logger.error(`Gemini generation failed: ${(err as Error).message}`);
      }
    }

    if (generated.length === 0) {
      generated = this.buildCatalogFallback(catalogSkills, excludedNames);
      source = 'CATALOG';
    }

    const saved = await this.prisma.executeInTransaction(async (tx) => {
      await tx.aiSuggestion.deleteMany({
        where: { userId, dismissed: false },
      });

      if (generated.length === 0) {
        return [];
      }

      await tx.aiSuggestion.createMany({
        data: generated.map((item) => ({
          userId,
          skillName: item.skillName,
          category: item.category,
          type: item.type,
          reason: item.reason,
          source,
          dismissed: false,
        })),
      });

      return tx.aiSuggestion.findMany({
        where: { userId, dismissed: false },
        orderBy: { createdAt: 'desc' },
      });
    });

    return {
      suggestions: saved,
      source,
      configured: this.genAI !== null,
      summary:
        source === 'GEMINI'
          ? `Personalized by Gemini AI for your ${teaches.length} skill(s) and ${wants.length} goal(s).`
          : this.genAI
            ? 'Gemini temporarily unavailable — showing top SkillSwap catalog recommendations.'
            : 'Add GEMINI_API_KEY in backend/.env to enable live Gemini AI recommendations (showing catalog picks).',
      generatedAt: new Date().toISOString(),
    };
  }

  async dismissSuggestion(userId: string, id: string) {
    const suggestion = await this.prisma.aiSuggestion.findUnique({ where: { id } });
    if (!suggestion) {
      throw new NotFoundException('Suggestion not found');
    }
    if (suggestion.userId !== userId) {
      throw new ForbiddenException("You cannot dismiss another student's suggestion");
    }

    return this.prisma.aiSuggestion.update({
      where: { id },
      data: { dismissed: true },
    });
  }

  private async callGemini(context: {
    university?: string | null;
    department?: string | null;
    bio?: string | null;
    teaches: string[];
    wants: string[];
    excluded: string[];
    categoryNames: string[];
  }): Promise<ParsedSuggestion[]> {
    if (!this.genAI) return [];

    const prompt = `You are an academic & peer-learning advisor on SkillSwap, a university student skill-exchange platform.

Student Profile:
- University: ${context.university || 'Not specified'}
- Department / Major: ${context.department || 'Not specified'}
- Bio: ${context.bio || 'Not specified'}
- Skills they currently TEACH: ${context.teaches.length > 0 ? context.teaches.join(', ') : 'None yet'}
- Skills they currently WANT TO LEARN: ${context.wants.length > 0 ? context.wants.join(', ') : 'None yet'}
- Do NOT suggest any of these already added or dismissed skills: ${context.excluded.join(', ') || 'None'}
- Available platform categories: ${context.categoryNames.join(', ') || 'Programming, Design, Languages, Academics, Career'}

Recommend exactly 6 distinct skills that would either help them grow professionally (type: "LEARN") or complement what they could offer peers (type: "TEACH").
Respond ONLY with a valid JSON array of objects, with NO markdown fences or commentary.
Each object must follow this exact schema:
[
  {
    "skillName": "Short Skill Name (2-30 chars)",
    "category": "Matching Category Name",
    "type": "LEARN",
    "reason": "One concise sentence explaining why this skill fits their background or boosts exchange matches."
  }
]`;

    const candidateModels = Array.from(new Set([this.modelName, 'gemini-2.5-flash']));
    let raw = '';
    let lastError: Error | null = null;

    for (const modelId of candidateModels) {
      try {
        const model = this.genAI.getGenerativeModel({ model: modelId });
        const result = await model.generateContent(prompt);
        raw = result.response.text().trim();
        lastError = null;
        break;
      } catch (err) {
        lastError = err as Error;
        this.logger.warn(`Gemini model "${modelId}" failed: ${lastError.message}`);
      }
    }

    if (lastError) {
      throw lastError;
    }

    const jsonMatch = raw.match(/\[[\s\S]*\]/);
    if (!jsonMatch) {
      throw new Error('Gemini did not return a JSON array');
    }

    const parsed = JSON.parse(jsonMatch[0]);
    if (!Array.isArray(parsed)) return [];

    const seen = new Set(context.excluded);
    const cleaned: ParsedSuggestion[] = [];

    for (const entry of parsed) {
      const name = typeof entry?.skillName === 'string' ? entry.skillName.trim() : '';
      if (!name || seen.has(name.toLowerCase())) continue;
      seen.add(name.toLowerCase());

      cleaned.push({
        skillName: name.slice(0, 60),
        category:
          typeof entry?.category === 'string' && entry.category.trim()
            ? entry.category.trim().slice(0, 60)
            : 'General',
        type: entry?.type === 'TEACH' ? AiSuggestionType.TEACH : AiSuggestionType.LEARN,
        reason:
          typeof entry?.reason === 'string' && entry.reason.trim()
            ? entry.reason.trim().slice(0, 220)
            : 'Complements your current skills and strengthens your exchange profile.',
      });

      if (cleaned.length >= 6) break;
    }

    return cleaned;
  }

  private buildCatalogFallback(
    catalogSkills: Array<{
      name: string;
      category?: { name: string } | null;
      _count?: { userSkills: number; learningGoals: number };
    }>,
    excludedNames: Set<string>,
  ): ParsedSuggestion[] {
    const picks: ParsedSuggestion[] = [];
    const seen = new Set(excludedNames);

    const sortedCatalog = [...catalogSkills].sort(
      (a, b) =>
        (b._count?.userSkills ?? 0) +
        (b._count?.learningGoals ?? 0) -
        ((a._count?.userSkills ?? 0) + (a._count?.learningGoals ?? 0)),
    );

    for (const s of sortedCatalog) {
      if (seen.has(s.name.toLowerCase())) continue;
      seen.add(s.name.toLowerCase());
      picks.push({
        skillName: s.name,
        category: s.category?.name || 'General',
        type:
          (s._count?.userSkills ?? 0) > (s._count?.learningGoals ?? 0)
            ? AiSuggestionType.LEARN
            : AiSuggestionType.TEACH,
        reason: `Active in ${s.category?.name || 'SkillSwap'} with ${s._count?.userSkills ?? 0} tutor(s) and ${s._count?.learningGoals ?? 0} learner goal(s).`,
      });
      if (picks.length >= 6) break;
    }

    const defaults: ParsedSuggestion[] = [
      {
        skillName: 'Python Programming',
        category: 'Programming',
        type: AiSuggestionType.LEARN,
        reason: 'High student demand across CS, data science, and automation projects.',
      },
      {
        skillName: 'UI/UX Design in Figma',
        category: 'Design',
        type: AiSuggestionType.LEARN,
        reason: 'Essential for building clean interfaces and collaborating on student projects.',
      },
      {
        skillName: 'Public Speaking',
        category: 'Communication',
        type: AiSuggestionType.TEACH,
        reason: 'Valuable cross-discipline skill for presentations, pitches, and interviews.',
      },
      {
        skillName: 'Data Analysis & SQL',
        category: 'Data & Analytics',
        type: AiSuggestionType.LEARN,
        reason: 'Pairs well with technical and business majors for internships and research.',
      },
      {
        skillName: 'Technical Interview Prep',
        category: 'Career',
        type: AiSuggestionType.TEACH,
        reason: 'Popular peer-exchange topic among upper-semester university students.',
      },
      {
        skillName: 'Git & GitHub Workflows',
        category: 'Engineering',
        type: AiSuggestionType.TEACH,
        reason: 'Practical collaboration foundation for every software and research team.',
      },
    ];

    for (const fallback of defaults) {
      if (picks.length >= 6) break;
      if (seen.has(fallback.skillName.toLowerCase())) continue;
      seen.add(fallback.skillName.toLowerCase());
      picks.push(fallback);
    }

    return picks;
  }
}
