import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  Brain,
  Check,
  Coins,
  Copy,
  ExternalLink,
  GraduationCap,
  Lock,
  Sparkles,
  Star,
  TrendingDown,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  LoadingState,
} from '@/components/ui';
import { api } from '@/lib/api';
import { useAuth } from '@/hooks/use-auth';
import type {
  CertificatesOverviewResponse,
  CreditsOverviewResponse,
  LeaderboardEntry,
} from '@/types';

const BADGE_ICONS: Record<string, typeof Award> = {
  Sparkles,
  GraduationCap,
  Star,
  Brain,
  Trophy,
};

export default function AchievementsPage() {
  const { user, refreshUser } = useAuth();
  const [credits, setCredits] = useState<CreditsOverviewResponse | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [certs, setCerts] = useState<CertificatesOverviewResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [issuingSkillId, setIssuingSkillId] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const loadAll = useCallback(async () => {
    try {
      const [creditsRes, lbRes, certsRes] = await Promise.all([
        api.get<CreditsOverviewResponse>('/credits/me'),
        api.get<{ leaderboard: LeaderboardEntry[] }>('/credits/leaderboard', { limit: '10' }),
        api.get<CertificatesOverviewResponse>('/certificates/me'),
      ]);
      setCredits(creditsRes);
      setLeaderboard(lbRes.leaderboard);
      setCerts(certsRes);
    } catch (err: any) {
      setError(err.message || 'Failed to load achievements data');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleIssueCertificate = async (skillId: string, skillName: string) => {
    setIssuingSkillId(skillId);
    setError('');
    setNotice('');
    try {
      await api.post('/certificates/issue', { skillId });
      await Promise.all([loadAll(), refreshUser()]);
      setNotice(`Verified certificate ready for ${skillName}.`);
    } catch (err: any) {
      setError(err.message || 'Could not issue certificate');
    } finally {
      setIssuingSkillId(null);
    }
  };

  const handleCopyVerifyLink = async (code: string) => {
    const url = `${window.location.origin}/verify/${code}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(null), 2000);
    } catch {
      // Ignore clipboard permission failure
    }
  };

  if (isLoading) {
    return <LoadingState message="Loading wallet, badges & certificates..." />;
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-surface-900 dark:text-white">
            Skill Wallet, Badges &amp; Certificates
          </h1>
          <p className="mt-1 text-sm text-surface-500 dark:text-surface-400">
            Earn 1 credit every time you teach a session, unlock milestone badges, climb the campus leaderboard, and verify your mentoring certificates.
          </p>
        </div>
        <Link to="/app/sessions">
          <Button size="sm" variant="outline">
            View Sessions
          </Button>
        </Link>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
          {error}
        </div>
      )}

      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300">
          {notice}
        </div>
      )}

      {/* Top Wallet Stats */}
      {credits && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="border-amber-200 bg-amber-50/50 dark:border-amber-900/40 dark:bg-amber-950/20">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-amber-800 dark:text-amber-300">
                  Skill Credits Balance
                </p>
                <Coins className="h-4 w-4 text-amber-600" />
              </div>
              <p className="mt-2 text-2xl font-bold text-surface-900 dark:text-white">
                {credits.balance}
              </p>
              <p className="mt-1 text-[11px] text-surface-500 dark:text-surface-400">
                Earned {credits.totalEarned} · Spent {credits.totalSpent}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-surface-500">Sessions Taught / Learned</p>
                <GraduationCap className="h-4 w-4 text-primary-600" />
              </div>
              <p className="mt-2 text-2xl font-bold text-surface-900 dark:text-white">
                {credits.completedTaught} / {credits.completedLearned}
              </p>
              <p className="mt-1 text-[11px] text-surface-500 dark:text-surface-400">
                Teach +1 credit per completed swap
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-surface-500">Badges Unlocked</p>
                <Trophy className="h-4 w-4 text-emerald-600" />
              </div>
              <p className="mt-2 text-2xl font-bold text-surface-900 dark:text-white">
                {credits.badges.length} / {credits.badgeCatalog.length}
              </p>
              <p className="mt-1 text-[11px] text-surface-500 dark:text-surface-400">
                Awarded automatically on milestones
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-surface-500">Verified Certificates</p>
                <Award className="h-4 w-4 text-primary-600" />
              </div>
              <p className="mt-2 text-2xl font-bold text-surface-900 dark:text-white">
                {certs?.issued.length ?? 0}
              </p>
              <p className="mt-1 text-[11px] text-surface-500 dark:text-surface-400">
                Public QR &amp; link verification
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Badges & Credit Ledger */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Trophy className="h-4 w-4 text-primary-600" />
              Achievement Badges
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {credits?.badgeCatalog.map((b) => {
              const Icon = BADGE_ICONS[b.icon] || Award;
              return (
                <div
                  key={b.slug}
                  className={`flex items-start gap-3 rounded-xl border p-3.5 transition-colors ${
                    b.unlocked
                      ? 'border-primary-200 bg-primary-50/40 dark:border-primary-900/50 dark:bg-primary-950/20'
                      : 'border-surface-200 bg-surface-50/40 opacity-75 dark:border-surface-800 dark:bg-surface-900/40'
                  }`}
                >
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      b.unlocked
                        ? 'bg-primary-600 text-white'
                        : 'bg-surface-200 text-surface-500 dark:bg-surface-800'
                    }`}
                  >
                    {b.unlocked ? <Icon className="h-5 w-5" /> : <Lock className="h-4 w-4" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-surface-900 dark:text-white">
                        {b.name}
                      </p>
                      <Badge variant={b.unlocked ? 'success' : 'secondary'} className="text-[10px]">
                        {b.unlocked ? 'Unlocked' : 'Locked'}
                      </Badge>
                    </div>
                    <p className="mt-0.5 text-xs text-surface-600 dark:text-surface-300">
                      {b.description}
                    </p>
                    <p className="mt-1 text-[11px] text-surface-400">
                      {b.unlocked && b.awardedAt
                        ? `Earned ${new Date(b.awardedAt).toLocaleDateString()}`
                        : `Goal: ${b.rule}`}
                    </p>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Coins className="h-4 w-4 text-amber-500" />
              Credit Transaction Ledger
            </CardTitle>
          </CardHeader>
          <CardContent>
            {!credits || credits.transactions.length === 0 ? (
              <p className="py-8 text-center text-xs text-surface-400">
                No credit transactions yet.
              </p>
            ) : (
              <div className="divide-y divide-surface-100 rounded-xl border border-surface-100 dark:divide-surface-800 dark:border-surface-800">
                {credits.transactions.slice(0, 10).map((tx) => {
                  const isPositive = tx.amount > 0;
                  return (
                    <div
                      key={tx.id}
                      className="flex items-center justify-between gap-3 px-4 py-3 text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                            isPositive
                              ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40'
                              : 'bg-amber-50 text-amber-700 dark:bg-amber-950/40'
                          }`}
                        >
                          {isPositive ? (
                            <TrendingUp className="h-3.5 w-3.5" />
                          ) : (
                            <TrendingDown className="h-3.5 w-3.5" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-medium text-surface-900 dark:text-surface-100">
                            {tx.description}
                          </p>
                          <p className="text-[11px] text-surface-400">
                            {new Date(tx.createdAt).toLocaleString()} · Balance: {tx.balanceAfter}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 font-semibold ${
                          isPositive
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-surface-700 dark:text-surface-300'
                        }`}
                      >
                        {tx.amount > 0 ? `+${tx.amount}` : tx.amount}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Verified Mentor Certificates */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Award className="h-4 w-4 text-primary-600" />
            Verified Peer Mentor Certificates
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          {certs && certs.eligibleSkills.length > 0 ? (
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-surface-400">
                Eligible Taught Skills
              </p>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {certs.eligibleSkills.map((sk) => (
                  <div
                    key={sk.skillId}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-surface-200 p-4 dark:border-surface-800"
                  >
                    <div>
                      <p className="text-sm font-semibold text-surface-900 dark:text-white">
                        {sk.skillName}
                      </p>
                      <p className="mt-1 text-xs text-surface-500 dark:text-surface-400">
                        {sk.sessionsTaught} completed {sk.sessionsTaught === 1 ? 'session' : 'sessions'} · {sk.hoursTaught} hrs taught
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant={sk.alreadyIssued ? 'outline' : 'default'}
                      disabled={issuingSkillId === sk.skillId}
                      onClick={() => handleIssueCertificate(sk.skillId, sk.skillName)}
                    >
                      <Award className="h-3.5 w-3.5" />
                      {issuingSkillId === sk.skillId
                        ? 'Issuing...'
                        : sk.alreadyIssued
                          ? 'Refresh Stats'
                          : 'Issue Certificate'}
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-surface-200 p-5 text-center dark:border-surface-800">
              <p className="text-sm font-medium text-surface-700 dark:text-surface-200">
                Complete at least 1 teaching session to unlock a Verified Mentor Certificate
              </p>
              <p className="mt-1 text-xs text-surface-500 dark:text-surface-400">
                Each certificate receives a unique verification code and scannable QR verification page.
              </p>
            </div>
          )}

          {certs && certs.issued.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-surface-400">
                Issued Certificates ({certs.issued.length})
              </p>
              <div className="grid gap-4 md:grid-cols-2">
                {certs.issued.map((c) => (
                  <div
                    key={c.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-primary-200 bg-primary-50/30 p-4 dark:border-primary-900/50 dark:bg-primary-950/20"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <Badge variant="default" className="font-mono text-[10px]">
                          {c.verificationCode}
                        </Badge>
                        <p className="mt-2 text-sm font-semibold text-surface-900 dark:text-white">
                          {c.title}
                        </p>
                        <p className="mt-1 text-xs text-surface-500 dark:text-surface-400">
                          {c.sessionsCount} sessions · {c.hoursTaught} hrs · Rating{' '}
                          {c.averageRating > 0 ? `${c.averageRating.toFixed(1)}★` : 'N/A'}
                        </p>
                      </div>
                      <span className="text-[11px] text-surface-400">
                        {new Date(c.issuedAt).toLocaleDateString()}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <Link to={`/verify/${c.verificationCode}`}>
                        <Button size="sm">
                          <ExternalLink className="h-3.5 w-3.5" />
                          View &amp; Print QR Certificate
                        </Button>
                      </Link>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleCopyVerifyLink(c.verificationCode)}
                      >
                        {copiedCode === c.verificationCode ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                            Copied Link
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            Copy Verify URL
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Campus Mentors Leaderboard */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Sparkles className="h-4 w-4 text-primary-600" />
            Campus Mentors Leaderboard
          </CardTitle>
        </CardHeader>
        <CardContent>
          {leaderboard.length === 0 ? (
            <p className="py-6 text-center text-xs text-surface-400">No active students ranked yet.</p>
          ) : (
            <div className="divide-y divide-surface-100 rounded-xl border border-surface-100 dark:divide-surface-800 dark:border-surface-800">
              {leaderboard.map((entry) => {
                const isMe = entry.userId === user?.id;
                return (
                  <div
                    key={entry.userId}
                    className={`flex flex-wrap items-center justify-between gap-4 px-4 py-3 ${
                      isMe ? 'bg-primary-50/50 dark:bg-primary-950/20' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                          entry.rank === 1
                            ? 'bg-amber-400 text-surface-900'
                            : entry.rank === 2
                              ? 'bg-surface-300 text-surface-900'
                              : entry.rank === 3
                                ? 'bg-amber-700 text-white'
                                : 'bg-surface-100 text-surface-600 dark:bg-surface-800 dark:text-surface-300'
                        }`}
                      >
                        #{entry.rank}
                      </span>
                      <Avatar src={entry.avatar} alt={entry.name} size="sm" />
                      <div className="min-w-0">
                        <Link
                          to={`/app/matches/${entry.userId}`}
                          className="truncate text-sm font-semibold text-surface-900 hover:text-primary-600 dark:text-white"
                        >
                          {entry.name} {isMe && <span className="text-xs text-primary-600">(You)</span>}
                        </Link>
                        <p className="truncate text-xs text-surface-500 dark:text-surface-400">
                          {entry.university || 'SkillSwap Student'}
                          {entry.department ? ` · ${entry.department}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs">
                      <Badge variant="outline">{entry.sessionsTaught} taught</Badge>
                      <Badge variant="outline">
                        {entry.averageRating > 0 ? `${entry.averageRating.toFixed(1)}★` : 'New'}
                      </Badge>
                      <Badge variant="secondary">{entry.badgesCount} badges</Badge>
                      <span className="font-semibold text-amber-700 dark:text-amber-300">
                        {entry.skillCredits} credits
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
