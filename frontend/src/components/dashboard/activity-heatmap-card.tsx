import { useEffect, useState } from 'react';
import { Flame, Sparkles, Trophy } from 'lucide-react';
import { Badge, Card, CardContent, CardHeader, CardTitle } from '@/components/ui';
import { api } from '@/lib/api';
import type { ActivityMetricsResponse } from '@/types';

function getCellColor(count: number): string {
  if (count >= 3) return 'bg-emerald-600 dark:bg-emerald-500';
  if (count === 2) return 'bg-emerald-400 dark:bg-emerald-600';
  if (count === 1) return 'bg-emerald-200 dark:bg-emerald-800';
  return 'bg-surface-100 dark:bg-surface-800';
}

/**
 * 16-week GitHub-style activity heatmap, weekly learning streak, and XP mastery tier.
 */
export function ActivityHeatmapCard() {
  const [metrics, setMetrics] = useState<ActivityMetricsResponse | null>(null);

  useEffect(() => {
    api
      .get<ActivityMetricsResponse>('/credits/activity')
      .then(setMetrics)
      .catch(() => {});
  }, []);

  if (!metrics) return null;

  // Group 112 days into 16 columns of 7 days each
  const weeks: Array<Array<{ date: string; count: number }>> = [];
  for (let i = 0; i < metrics.heatmap.length; i += 7) {
    weeks.push(metrics.heatmap.slice(i, i + 7));
  }

  const progressPct = metrics.nextTierXp
    ? Math.min(100, Math.round((metrics.xp / metrics.nextTierXp) * 100))
    : 100;

  return (
    <Card>
      <CardHeader className="flex flex-col gap-2 pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Flame className="h-4 w-4 text-orange-500" />
          <CardTitle className="text-base">Learning Streak &amp; Activity Heatmap</CardTitle>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="default" className="gap-1">
            <Trophy className="h-3 w-3" />
            {metrics.tier} ({metrics.xp} XP)
          </Badge>
          <Badge variant="warning" className="gap-1">
            <Flame className="h-3 w-3" />
            {metrics.currentStreakWeeks}w streak
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* XP progress bar */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-surface-600 dark:text-surface-300">
            <span className="flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-primary-600" />
              {metrics.nextTierXp
                ? `${metrics.nextTierXp - metrics.xp} XP to next rank`
                : 'Maximum Campus Rank Unlocked'}
            </span>
            <span className="font-semibold">
              {metrics.totalActivities} total actions · Best streak: {metrics.longestStreakWeeks}w
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-surface-100 dark:bg-surface-800">
            <div
              className="h-full rounded-full bg-primary-600 transition-all"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* 16-week contribution grid */}
        <div className="overflow-x-auto pb-1">
          <div className="inline-flex gap-1.5">
            {weeks.map((week, wIdx) => (
              <div key={wIdx} className="flex flex-col gap-1.5">
                {week.map((day) => (
                  <div
                    key={day.date}
                    title={`${day.date}: ${day.count} activity`}
                    className={`h-3.5 w-3.5 rounded-[3px] ${getCellColor(day.count)}`}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between text-[11px] text-surface-400">
          <span>Last 16 weeks (sessions, quizzes &amp; reviews)</span>
          <div className="flex items-center gap-1">
            <span>Less</span>
            <span className="h-2.5 w-2.5 rounded-[2px] bg-surface-100 dark:bg-surface-800" />
            <span className="h-2.5 w-2.5 rounded-[2px] bg-emerald-200 dark:bg-emerald-800" />
            <span className="h-2.5 w-2.5 rounded-[2px] bg-emerald-400 dark:bg-emerald-600" />
            <span className="h-2.5 w-2.5 rounded-[2px] bg-emerald-600 dark:bg-emerald-500" />
            <span>More</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
