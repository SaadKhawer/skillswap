import { useEffect, useState } from 'react';
import {
  Brain, CheckCircle2, Sparkles, RefreshCw, ListChecks, HelpCircle, XCircle, Award,
} from 'lucide-react';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle } from '@/components/ui';
import { useAuth } from '@/hooks/use-auth';
import { api } from '@/lib/api';
import type { SessionStudyGuide, UserBadge } from '@/types';

interface SessionStudyGuideCardProps {
  sessionId: string;
  initialGuide?: SessionStudyGuide | null;
}

export function SessionStudyGuideCard({
  sessionId,
  initialGuide,
}: SessionStudyGuideCardProps) {
  const { refreshUser } = useAuth();
  const [guide, setGuide] = useState<SessionStudyGuide | null>(initialGuide ?? null);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [resultFeedback, setResultFeedback] = useState<{
    score: number;
    correctCount: number;
    totalQuestions: number;
    newlyAwardedBadges: UserBadge[];
  } | null>(null);

  useEffect(() => {
    setGuide(initialGuide ?? null);
  }, [initialGuide]);

  const handleGenerate = async () => {
    setIsGenerating(true);
    setError('');
    setResultFeedback(null);
    setSelectedAnswers({});
    try {
      const res = await api.post<{ studyGuide: SessionStudyGuide }>(
        `/ai/sessions/${sessionId}/study-guide`,
      );
      setGuide(res.studyGuide);
    } catch (err: any) {
      setError(err.message || 'Could not generate AI study guide');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSubmitQuiz = async () => {
    if (!guide) return;
    const answers = guide.quizQuestions.map((_, idx) => selectedAnswers[idx] ?? -1);
    if (answers.some((a) => a < 0)) {
      setError('Please answer all quiz questions before submitting.');
      return;
    }

    setIsSubmitting(true);
    setError('');
    try {
      const res = await api.post<{
        studyGuide: SessionStudyGuide;
        score: number;
        correctCount: number;
        totalQuestions: number;
        newlyAwardedBadges: UserBadge[];
      }>(`/ai/sessions/${sessionId}/study-guide/submit`, { answers });
      setGuide(res.studyGuide);
      setResultFeedback({
        score: res.score,
        correctCount: res.correctCount,
        totalQuestions: res.totalQuestions,
        newlyAwardedBadges: res.newlyAwardedBadges ?? [],
      });
      await refreshUser();
    } catch (err: any) {
      setError(err.message || 'Could not submit quiz');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Brain className="h-4 w-4 text-primary-600" />
            <CardTitle className="text-base">AI Session Summary & Practice Quiz</CardTitle>
            {guide && (
              <Badge variant={guide.source === 'GEMINI' ? 'default' : 'secondary'} className="text-[10px]">
                {guide.source === 'GEMINI' ? 'Gemini AI' : 'Study Template'}
              </Badge>
            )}
            {guide?.learnerScore !== null && guide?.learnerScore !== undefined && (
              <Badge variant={guide.learnerScore >= 80 ? 'success' : 'warning'} className="text-[10px]">
                Best Score: {guide.learnerScore}%
              </Badge>
            )}
          </div>
          <p className="text-xs text-surface-500 dark:text-surface-400">
            Generate a personalized recap, key takeaways, and 5-question comprehension check from this session.
          </p>
        </div>

        <Button
          size="sm"
          variant={guide ? 'outline' : 'default'}
          onClick={handleGenerate}
          disabled={isGenerating}
        >
          {guide ? <RefreshCw className="h-3.5 w-3.5" /> : <Sparkles className="h-3.5 w-3.5" />}
          {isGenerating ? 'Generating...' : guide ? 'Regenerate Quiz' : 'Generate AI Quiz & Summary'}
        </Button>
      </CardHeader>

      <CardContent className="space-y-5">
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
            {error}
          </div>
        )}

        {!guide ? (
          <div className="rounded-xl border border-dashed border-surface-200 bg-surface-50/60 p-6 text-center dark:border-surface-800 dark:bg-surface-900/40">
            <Sparkles className="mx-auto h-6 w-6 text-primary-500" />
            <p className="mt-2 text-sm font-medium text-surface-800 dark:text-surface-200">
              No AI study guide generated yet
            </p>
            <p className="mt-1 text-xs text-surface-500 dark:text-surface-400">
              Add shared notes above or click &ldquo;Generate AI Quiz &amp; Summary&rdquo; to create an instant quiz.
            </p>
          </div>
        ) : (
          <>
            {/* Summary & Takeaways */}
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-primary-100 bg-primary-50/40 p-4 dark:border-primary-900/40 dark:bg-primary-950/20">
                <p className="text-xs font-semibold uppercase tracking-wider text-primary-700 dark:text-primary-300">
                  Session Recap
                </p>
                <p className="mt-2 text-sm leading-relaxed text-surface-700 dark:text-surface-200">
                  {guide.summary}
                </p>
              </div>

              <div className="rounded-xl border border-surface-200 p-4 dark:border-surface-800">
                <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-surface-500">
                  <ListChecks className="h-3.5 w-3.5 text-emerald-600" />
                  Key Takeaways & Tasks
                </p>
                <ul className="mt-2 space-y-1.5 text-xs text-surface-700 dark:text-surface-300">
                  {guide.keyTakeaways.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                      <span>{item}</span>
                    </li>
                  ))}
                  {guide.practiceTasks.map((task, idx) => (
                    <li key={`task-${idx}`} className="flex items-start gap-2 text-primary-700 dark:text-primary-300">
                      <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>Practice: {task}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {resultFeedback && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-4 dark:border-emerald-900/50 dark:bg-emerald-950/30">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-emerald-800 dark:text-emerald-200">
                    Quiz Score: {resultFeedback.score}% ({resultFeedback.correctCount}/{resultFeedback.totalQuestions} correct)
                  </p>
                  {resultFeedback.newlyAwardedBadges.length > 0 && (
                    <Badge variant="success" className="gap-1">
                      <Award className="h-3 w-3" />
                      Unlocked: {resultFeedback.newlyAwardedBadges.map((b) => b.name).join(', ')}
                    </Badge>
                  )}
                </div>
              </div>
            )}

            {/* Interactive Quiz */}
            <div className="space-y-3">
              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-surface-500">
                <HelpCircle className="h-3.5 w-3.5 text-primary-600" />
                Comprehension Check ({guide.quizQuestions.length} Questions)
              </p>

              {guide.quizQuestions.map((q, qIdx) => {
                const chosen = selectedAnswers[qIdx];
                const isSubmitted = resultFeedback !== null;

                return (
                  <div
                    key={qIdx}
                    className="rounded-xl border border-surface-200 p-4 dark:border-surface-800"
                  >
                    <p className="text-sm font-medium text-surface-900 dark:text-white">
                      {qIdx + 1}. {q.question}
                    </p>
                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      {q.options.map((opt, optIdx) => {
                        const isChosen = chosen === optIdx;
                        const isRight = q.correctIndex === optIdx;

                        let styleClass =
                          'border-surface-200 bg-white text-surface-700 hover:border-primary-300 dark:border-surface-700 dark:bg-surface-900 dark:text-surface-200';
                        if (isSubmitted) {
                          if (isRight) {
                            styleClass =
                              'border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200';
                          } else if (isChosen && !isRight) {
                            styleClass =
                              'border-red-400 bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300';
                          }
                        } else if (isChosen) {
                          styleClass =
                            'border-primary-600 bg-primary-50 text-primary-800 dark:bg-primary-950/40 dark:text-primary-200';
                        }

                        return (
                          <button
                            key={optIdx}
                            type="button"
                            disabled={isSubmitted}
                            onClick={() =>
                              setSelectedAnswers((prev) => ({ ...prev, [qIdx]: optIdx }))
                            }
                            className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-xs font-medium transition-colors ${styleClass}`}
                          >
                            <span>{opt}</span>
                            {isSubmitted && isRight && (
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                            )}
                            {isSubmitted && isChosen && !isRight && (
                              <XCircle className="h-3.5 w-3.5 shrink-0 text-red-500" />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {isSubmitted && (
                      <p className="mt-2.5 text-xs text-surface-500 dark:text-surface-400">
                        <span className="font-semibold">Explanation:</span> {q.explanation}
                      </p>
                    )}
                  </div>
                );
              })}

              {resultFeedback === null && (
                <div className="flex justify-end">
                  <Button onClick={handleSubmitQuiz} disabled={isSubmitting}>
                    <CheckCircle2 className="h-4 w-4" />
                    {isSubmitting ? 'Grading...' : 'Submit Quiz Answers'}
                  </Button>
                </div>
              )}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
