import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Coins, Trophy, Award, ArrowRight, Sparkles } from 'lucide-react';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle } from '@/components/ui';
import { api } from '@/lib/api';
import type { CreditsOverviewResponse } from '@/types';

export function CreditsBadgesCard() {
  const [data, setData] = useState<CreditsOverviewResponse | null>(null);

  useEffect(() => {
    api
      .get<CreditsOverviewResponse>('/credits/me')
      .then(setData)
      .catch(() => {});
  }, []);

  if (!data) return null;

  return (
    <Card>
      <CardHeader className="flex flex-col gap-2 pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Coins className="h-4 w-4 text-amber-500" />
          <CardTitle className="text-base">Skill Credits & Achievements</CardTitle>
        </div>
        <Link to="/app/achievements">
          <Button size="sm" variant="outline" className="gap-1.5 text-xs">
            Wallet, Leaderboard & Certificates
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </Link>
      </CardHeader>

      <CardContent>
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 dark:border-amber-900/40 dark:bg-amber-950/20">
            <p className="text-xs font-medium text-amber-800 dark:text-amber-300">
              Time-Credit Balance
            </p>
            <p className="mt-1 text-2xl font-bold text-surface-900 dark:text-white">
              {data.balance} {data.balance === 1 ? 'Credit' : 'Credits'}
            </p>
            <p className="mt-1 text-[11px] text-surface-600 dark:text-surface-400">
              Teach +1 credit · Learn -1 credit ({data.completedTaught} taught / {data.completedLearned} learned)
            </p>
          </div>

          <div className="rounded-xl border border-surface-200 p-4 md:col-span-2 dark:border-surface-800">
            <div className="flex items-center justify-between">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-surface-700 dark:text-surface-200">
                <Trophy className="h-3.5 w-3.5 text-primary-600" />
                Unlocked Badges ({data.badges.length}/{data.badgeCatalog.length})
              </p>
              <Link
                to="/app/achievements"
                className="text-xs font-medium text-primary-600 hover:underline dark:text-primary-400"
              >
                View all
              </Link>
            </div>

            {data.badges.length === 0 ? (
              <p className="mt-3 flex items-center gap-2 text-xs text-surface-500 dark:text-surface-400">
                <Sparkles className="h-3.5 w-3.5 text-primary-500" />
                Complete your first teaching or learning session to unlock your first SkillSwap badge.
              </p>
            ) : (
              <div className="mt-3 flex flex-wrap gap-2">
                {data.badges.map((badge) => (
                  <Badge key={badge.id} variant="default" className="gap-1 py-1 text-xs">
                    <Award className="h-3 w-3" />
                    {badge.name}
                  </Badge>
                ))}
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
