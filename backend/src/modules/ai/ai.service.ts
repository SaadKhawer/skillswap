import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  ForbiddenException,
  Optional,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AiSuggestionType } from '@prisma/client';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { PrismaService } from '../../common/prisma/prisma.service';
import { CreditsService } from '../credits/credits.service';

export interface StudyQuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

interface ParsedStudyGuide {
  summary: string;
  keyTakeaways: string[];
  quizQuestions: StudyQuizQuestion[];
  practiceTasks: string[];
}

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
    @Optional() private readonly creditsService?: CreditsService,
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
    const raw = await this.runGeminiPrompt(prompt, candidateModels);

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

  /**
   * Shared Gemini completion runner with automatic fallback across configured candidate models.
   */
  private async runGeminiPrompt(prompt: string, candidateModels?: string[]): Promise<string> {
    if (!this.genAI) {
      throw new Error('Gemini API key is not configured');
    }

    const models = candidateModels ?? Array.from(new Set([this.modelName, 'gemini-2.5-flash']));
    let lastError: Error | null = null;

    for (const modelId of models) {
      try {
        const model = this.genAI.getGenerativeModel({ model: modelId });
        const result = await model.generateContent(prompt);
        return result.response.text().trim();
      } catch (err) {
        lastError = err as Error;
        this.logger.warn(`Gemini model "${modelId}" failed: ${lastError.message}`);
      }
    }

    throw lastError ?? new Error('Gemini generation failed');
  }

  private async assertSessionParticipant(userId: string, sessionId: string) {
    const session = await this.prisma.session.findUnique({
      where: { id: sessionId },
      include: {
        skill: { include: { category: true } },
      },
    });

    if (!session) {
      throw new NotFoundException('Session not found');
    }

    if (session.teacherId !== userId && session.learnerId !== userId) {
      throw new ForbiddenException('You do not have permission to access this session');
    }

    return session;
  }

  async getSessionStudyGuide(userId: string, sessionId: string) {
    await this.assertSessionParticipant(userId, sessionId);
    const guide = await this.prisma.sessionStudyGuide.findUnique({
      where: { sessionId },
    });
    return {
      studyGuide: guide,
      configured: this.genAI !== null,
    };
  }

  async generateSessionStudyGuide(userId: string, sessionId: string) {
    const session = await this.assertSessionParticipant(userId, sessionId);
    const skillName = session.skill?.name || 'Skill Exchange';
    const categoryName = session.skill?.category?.name || 'General';
    const notesContext = [session.notes, session.collaborativeNotes]
      .filter((v) => v && v.trim().length > 0)
      .join('\n\n')
      .slice(0, 3500);

    let parsedGuide: ParsedStudyGuide | null = null;
    let source: 'GEMINI' | 'FALLBACK' = 'FALLBACK';

    if (this.genAI) {
      try {
        const prompt = `You are a university peer-tutoring assistant on SkillSwap.
Create a focused post-session study guide and interactive 5-question multiple-choice quiz based on this student session.

Session Details:
- Skill Topic: ${skillName} (${categoryName})
- Planned Duration: ${session.duration ?? 60} minutes
- Session & Collaborative Notes:
${notesContext || 'No written notes were captured yet; base the study guide on core fundamentals and practical application of ' + skillName + '.'}

Respond ONLY with valid JSON (no markdown fences) using this exact structure:
{
  "summary": "2-3 sentence recap of what was covered and why it matters.",
  "keyTakeaways": ["3 to 4 concise bullet takeaways"],
  "quizQuestions": [
    {
      "question": "Clear conceptual or practical question about ${skillName}",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctIndex": 0,
      "explanation": "One short sentence explaining the correct answer."
    }
  ],
  "practiceTasks": ["3 concrete follow-up exercises to reinforce the session"]
}
Provide exactly 5 quizQuestions with 4 options each and correctIndex between 0 and 3.`;

        const raw = await this.runGeminiPrompt(prompt);
        const match = raw.match(/\{[\s\S]*\}/);
        if (match) {
          const obj = JSON.parse(match[0]);
          const validQuestions: StudyQuizQuestion[] = Array.isArray(obj?.quizQuestions)
            ? obj.quizQuestions
                .filter(
                  (q: any) =>
                    typeof q?.question === 'string' &&
                    Array.isArray(q?.options) &&
                    q.options.length === 4 &&
                    typeof q?.correctIndex === 'number' &&
                    q.correctIndex >= 0 &&
                    q.correctIndex <= 3,
                )
                .slice(0, 5)
                .map((q: any) => ({
                  question: String(q.question).trim(),
                  options: q.options.map((opt: any) => String(opt).trim()),
                  correctIndex: Number(q.correctIndex),
                  explanation:
                    typeof q.explanation === 'string' && q.explanation.trim()
                      ? q.explanation.trim()
                      : 'Review the core concept discussed during the session.',
                }))
            : [];

          if (typeof obj?.summary === 'string' && validQuestions.length >= 3) {
            parsedGuide = {
              summary: obj.summary.trim(),
              keyTakeaways: Array.isArray(obj.keyTakeaways)
                ? obj.keyTakeaways.map((t: any) => String(t).trim()).filter(Boolean).slice(0, 5)
                : [],
              quizQuestions: validQuestions,
              practiceTasks: Array.isArray(obj.practiceTasks)
                ? obj.practiceTasks.map((t: any) => String(t).trim()).filter(Boolean).slice(0, 4)
                : [],
            };
            source = 'GEMINI';
          }
        }
      } catch (err) {
        this.logger.warn(`Gemini study-guide fallback triggered: ${(err as Error).message}`);
      }
    }

    if (!parsedGuide) {
      parsedGuide = this.buildStudyGuideFallback(skillName, notesContext);
      source = 'FALLBACK';
    }

    const saved = await this.prisma.sessionStudyGuide.upsert({
      where: { sessionId },
      create: {
        sessionId,
        summary: parsedGuide.summary,
        keyTakeaways: parsedGuide.keyTakeaways as any,
        quizQuestions: parsedGuide.quizQuestions as any,
        practiceTasks: parsedGuide.practiceTasks as any,
        source,
      },
      update: {
        summary: parsedGuide.summary,
        keyTakeaways: parsedGuide.keyTakeaways as any,
        quizQuestions: parsedGuide.quizQuestions as any,
        practiceTasks: parsedGuide.practiceTasks as any,
        source,
        learnerScore: null,
        completedAt: null,
      },
    });

    return {
      studyGuide: saved,
      configured: this.genAI !== null,
    };
  }

  async submitSessionQuiz(userId: string, sessionId: string, answers: number[]) {
    await this.assertSessionParticipant(userId, sessionId);

    const guide = await this.prisma.sessionStudyGuide.findUnique({
      where: { sessionId },
    });

    if (!guide) {
      throw new NotFoundException('Generate a study guide before submitting quiz answers');
    }

    const questions = (guide.quizQuestions as unknown as StudyQuizQuestion[]) || [];
    if (questions.length === 0) {
      throw new BadRequestException('This study guide has no quiz questions');
    }

    let correctCount = 0;
    questions.forEach((q, idx) => {
      if (answers[idx] === q.correctIndex) {
        correctCount += 1;
      }
    });

    const score = Math.round((correctCount / questions.length) * 100);

    const updated = await this.prisma.sessionStudyGuide.update({
      where: { sessionId },
      data: {
        learnerScore: score,
        completedAt: new Date(),
      },
    });

    const newlyAwardedBadges =
      (await this.creditsService?.evaluateAndAwardBadges(userId)) ?? [];

    return {
      studyGuide: updated,
      score,
      correctCount,
      totalQuestions: questions.length,
      newlyAwardedBadges,
    };
  }

  private buildStudyGuideFallback(skillName: string, notesContext: string): ParsedStudyGuide {
    return {
      summary: notesContext
        ? `This ${skillName} peer session covered hands-on concepts captured in your shared session notes. Review the takeaways below and test your recall with the 5-question check.`
        : `This ${skillName} session introduced core principles and practical workflows. Complete the quick comprehension quiz and practice tasks below to lock in what you learned.`,
      keyTakeaways: [
        `Break down ${skillName} tasks into small, verifiable steps before writing full solutions.`,
        'Identify common mistakes early by testing assumptions against concrete examples.',
        'Document reusable patterns in your session pad so both peers can revisit them later.',
      ],
      quizQuestions: [
        {
          question: `What is the most effective way to retain new concepts after a ${skillName} session?`,
          options: [
            'Apply them in a small hands-on exercise within 24 hours',
            'Wait until exams to look at notes again',
            'Skip practice and only watch recordings',
            'Memorize syntax without understanding why it works',
          ],
          correctIndex: 0,
          explanation: 'Active recall and immediate hands-on practice cement long-term understanding.',
        },
        {
          question: `When troubleshooting an issue in ${skillName}, what should you do first?`,
          options: [
            'Rewrite everything from scratch immediately',
            'Isolate the smallest failing input or step and verify expectations',
            'Ignore warnings and change unrelated files',
            'Stop asking clarifying questions',
          ],
          correctIndex: 1,
          explanation: 'Isolating a minimal reproducible case locates root causes quickly.',
        },
        {
          question: 'Why are shared collaborative notes useful during a peer exchange?',
          options: [
            'They replace the need to communicate',
            'They capture live examples, terminology, and next steps for both peers',
            'They automatically finish assignments for you',
            'They lock the session from future reviews',
          ],
          correctIndex: 1,
          explanation: 'Shared notes act as a persistent reference of code and explanations.',
        },
        {
          question: `How can you verify mastery of a ${skillName} sub-topic before teaching someone else?`,
          options: [
            'Explain the concept simply and walk through an example without notes',
            'Copy definitions verbatim',
            'Avoid edge cases',
            'Only study definitions',
          ],
          correctIndex: 0,
          explanation: 'Teaching a clear example exposes any remaining gaps in understanding.',
        },
        {
          question: 'What makes a follow-up peer session most productive?',
          options: [
            'Arriving without a goal',
            'Bringing specific questions from your practice attempts',
            'Changing topics every 5 minutes',
            'Skipping feedback after the call',
          ],
          correctIndex: 1,
          explanation: 'Targeted questions from real practice turn sessions into rapid breakthroughs.',
        },
      ],
      practiceTasks: [
        `Build a 15-minute mini exercise applying today's ${skillName} takeaway.`,
        'Summarize the trickiest concept in 3 sentences inside the collaborative notes pad.',
        'Schedule a follow-up swap or leave peer feedback to close the learning loop.',
      ],
    };
  }

  async getCopilotHistory(userId: string) {
    const messages = await this.prisma.copilotMessage.findMany({
      where: { userId },
      orderBy: { createdAt: 'asc' },
      take: 40,
    });
    return {
      messages,
      configured: this.genAI !== null,
    };
  }

  async clearCopilotHistory(userId: string) {
    await this.prisma.copilotMessage.deleteMany({ where: { userId } });
    return { cleared: true };
  }

  async askCopilot(userId: string, rawMessage: string) {
    const message = rawMessage.trim();
    if (!message) {
      throw new BadRequestException('Please enter a message for the AI Copilot');
    }

    const [student, activePeers, recentHistory] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          skillCredits: true,
          profile: {
            select: { firstName: true, lastName: true, university: true, department: true },
          },
          userSkills: { include: { skill: true } },
          learningGoals: { include: { skill: true } },
        },
      }),
      this.prisma.userSkill.findMany({
        where: {
          userId: { not: userId },
          user: { status: 'ACTIVE' },
        },
        include: {
          skill: true,
          user: {
            select: {
              id: true,
              profile: { select: { firstName: true, lastName: true, university: true } },
            },
          },
        },
        take: 15,
      }),
      this.prisma.copilotMessage.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 6,
      }),
    ]);

    const teaches = student?.userSkills.map((s) => s.skill.name) ?? [];
    const goals = student?.learningGoals.map((g) => g.skill.name) ?? [];
    const peerDirectory = activePeers
      .map((p) => {
        const name = p.user.profile
          ? `${p.user.profile.firstName} ${p.user.profile.lastName}`.trim()
          : 'Peer';
        return `${name} teaches ${p.skill.name} (${p.level})`;
      })
      .slice(0, 10);

    let replyText = '';
    if (this.genAI) {
      try {
        const historyBlock = [...recentHistory]
          .reverse()
          .map((m) => `${m.role === 'USER' ? 'Student' : 'Copilot'}: ${m.content}`)
          .join('\n');

        const prompt = `You are SkillSwap AI Study & Career Copilot for university students.
Be practical, encouraging, and concise (under 180 words, clean bullet points allowed, no hype filler).

Student Context:
- Name: ${student?.profile?.firstName || 'Student'} (${student?.profile?.university || 'University'} ${student?.profile?.department || ''})
- Skill Credits Balance: ${student?.skillCredits ?? 3}
- Skills they teach: ${teaches.join(', ') || 'None added yet'}
- Learning goals: ${goals.join(', ') || 'None added yet'}
- Available campus peer tutors on SkillSwap: ${peerDirectory.join(' | ') || 'No peers listed yet'}

Recent conversation:
${historyBlock || 'None'}

Student question:
${message}`;

        replyText = await this.runGeminiPrompt(prompt);
      } catch (err) {
        this.logger.warn(`Copilot Gemini fallback triggered: ${(err as Error).message}`);
      }
    }

    if (!replyText) {
      const matchedTutors = activePeers
        .filter((p) =>
          goals.some((g) => p.skill.name.toLowerCase().includes(g.toLowerCase())) ||
          message.toLowerCase().includes(p.skill.name.toLowerCase()),
        )
        .slice(0, 3)
        .map((p) => {
          const name = p.user.profile
            ? `${p.user.profile.firstName} ${p.user.profile.lastName}`.trim()
            : 'Peer';
          return `${name} (${p.skill.name})`;
        });

      replyText = [
        `Here is a quick plan based on your SkillSwap profile (${student?.skillCredits ?? 3} credits available):`,
        goals.length > 0
          ? `• Focus goal(s): ${goals.join(', ')}. Schedule a 45–60 min peer swap and use the Live Collaborative Whiteboard & Code Pad.`
          : '• Add a Learning Goal first so Smart Matches can pair you with the right campus tutor.',
        matchedTutors.length > 0
          ? `• Campus peers currently teaching relevant skills: ${matchedTutors.join(', ')}.`
          : '• Visit Find Students or Smart Matches to browse available peer tutors.',
        '• Tip: Teaching one session earns +1 Skill Credit and unlocks your Verified Mentor Certificate.',
      ].join('\n');
    }

    const [userMsg, assistantMsg] = await this.prisma.executeInTransaction(async (tx) => {
      const u = await tx.copilotMessage.create({
        data: { userId, role: 'USER', content: message },
      });
      const a = await tx.copilotMessage.create({
        data: { userId, role: 'ASSISTANT', content: replyText },
      });
      return [u, a];
    });

    return {
      userMessage: userMsg,
      assistantMessage: assistantMsg,
      configured: this.genAI !== null,
    };
  }
}
