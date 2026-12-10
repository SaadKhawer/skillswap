import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus, BookOpen, Target, Users, Bell, Calendar as CalendarIcon,
  ChevronLeft, ChevronRight, ArrowLeftRight, Check, X,
  Clock, Edit3, AlertCircle, RefreshCw, ArrowRight, Gift,
} from 'lucide-react';
import {
  Avatar, Badge, Button, Card, CardContent, CardHeader, CardTitle,
  EmptyState, Skeleton,
} from '@/components/ui';
import { LearningActivityChart } from '@/components/dashboard/learning-activity-chart';
import { ProgressRing } from '@/components/dashboard/progress-ring';
import { CreditsBadgesCard } from '@/components/dashboard/credits-badges-card';
import { ActivityHeatmapCard } from '@/components/dashboard/activity-heatmap-card';
import { AiSuggestionsCard } from '@/components/ai/ai-suggestions';
import { SendRequestDialog } from '@/components/exchange/send-request-dialog';
import { api } from '@/lib/api';
import { useAuth } from '@/hooks/use-auth';
import { EXCHANGE_REQUEST_STATUS } from '@/lib/constants';
import { cn } from '@/lib/utils';
import type { DashboardSummary, ExchangeRequestStatus, User } from '@/types';

function DashboardSkeleton() {
  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="grid gap-4 lg:grid-cols-12">
        <Skeleton className="h-32 rounded-2xl lg:col-span-4" />
        <Skeleton className="h-32 rounded-2xl lg:col-span-2" />
        <Skeleton className="h-32 rounded-2xl lg:col-span-2" />
        <Skeleton className="h-32 rounded-2xl lg:col-span-2" />
        <Skeleton className="h-32 rounded-2xl lg:col-span-2" />
      </div>
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        <Skeleton className="h-72 rounded-2xl" />
        <Skeleton className="h-72 rounded-2xl" />
        <Skeleton className="h-72 rounded-2xl" />
      </div>
      <div className="grid gap-5 lg:grid-cols-12">
        <Skeleton className="h-64 rounded-2xl lg:col-span-5" />
        <Skeleton className="h-64 rounded-2xl lg:col-span-3" />
        <Skeleton className="h-64 rounded-2xl lg:col-span-4" />
      </div>
    </div>
  );
}

function getWeekDays(offsetWeeks: number) {
  const today = new Date();
  const currentDay = today.getDay(); // 0=Sun
  const start = new Date(today);
  start.setDate(today.getDate() - currentDay + offsetWeeks * 7);

  return Array.from({ length: 7 }).map((_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const isToday =
      d.getDate() === today.getDate() &&
      d.getMonth() === today.getMonth() &&
      d.getFullYear() === today.getFullYear();
    return {
      date: d,
      dayName: d.toLocaleDateString('en-US', { weekday: 'short' }),
      dayNum: d.getDate(),
      isToday,
    };
  });
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [weekOffset, setWeekOffset] = useState(0);
  const [assignmentFilter, setAssignmentFilter] = useState<'all' | 'PENDING' | 'ACCEPTED'>('all');
  const [busyRequestId, setBusyRequestId] = useState<string | null>(null);
  const [requestTarget, setRequestTarget] = useState<{
    receiver: User;
    defaultSkillId?: string;
  } | null>(null);

  const loadDashboard = useCallback(async () => {
    setError('');
    try {
      const data = await api.get<DashboardSummary>('/dashboard/summary');
      setSummary(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load dashboard data');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleRequestAction = async (
    id: string,
    action: 'accept' | 'reject' | 'cancel',
  ) => {
    setBusyRequestId(id);
    try {
      await api.patch(`/exchange-requests/${id}/${action}`);
      await loadDashboard();
    } catch (err: any) {
      setError(err.message || `Failed to ${action} request`);
    } finally {
      setBusyRequestId(null);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.patch('/dashboard/notifications/read-all');
      setSummary((prev) =>
        prev
          ? {
              ...prev,
              notifications: {
                items: prev.notifications.items.map((n) => ({ ...n, read: true })),
                unreadCount: 0,
              },
            }
          : prev,
      );
    } catch {
      // Ignore
    }
  };

  if (isLoading) {
    return <DashboardSkeleton />;
  }

  if (error && !summary) {
    return (
      <div className="mx-auto max-w-3xl">
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <AlertCircle className="h-8 w-8 text-red-500" />
            <h2 className="mt-3 text-base font-semibold text-surface-900 dark:text-surface-50">
              Unable to load your dashboard
            </h2>
            <p className="mt-1 text-sm text-surface-500 dark:text-surface-400">{error}</p>
            <Button
              size="sm"
              className="mt-4"
              onClick={() => {
                setIsLoading(true);
                loadDashboard();
              }}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!summary) return null;

  const firstName = user?.profile?.firstName || 'Student';
  const {
    overview,
    profileCompletion,
    learningGoals,
    recentRequests,
    upcomingSessions,
    notifications,
    smartMatches,
  } = summary;

  const weekDays = getWeekDays(weekOffset);
  const calendarMonthLabel = weekDays[3].date.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const filteredRequests = recentRequests.filter((req) =>
    assignmentFilter === 'all' ? true : req.status === assignmentFilter,
  );

  // Real session completion percentage
  const totalTrackedSessions = overview.completedSessions + upcomingSessions.length;
  const sessionRate =
    totalTrackedSessions > 0
      ? Math.round((overview.completedSessions / totalTrackedSessions) * 100)
      : 0;

  // Next actionable incoming pending request or next upcoming session
  const pendingIncomingRequest = recentRequests.find(
    (r) => r.receiverId === user?.id && r.status === 'PENDING',
  );
  const nextSession = upcomingSessions[0];

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      {error && (
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </span>
          <Button variant="ghost" size="sm" onClick={loadDashboard}>
            Retry
          </Button>
        </div>
      )}

      {/* ═══════════════ ROW 1: Greeting + Dashed "+" + 3 Quick Action Cards ═══════════════ */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-12">
        {/* Greeting */}
        <div className="col-span-2 flex flex-col justify-center lg:col-span-4">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-surface-900 dark:text-white">
              Hi, {firstName}!
            </h1>
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-primary-100 text-xs font-bold text-primary-700 dark:bg-primary-900/60 dark:text-primary-300">
              {overview.totalSkillsOffered}
            </span>
          </div>
          <p className="mt-1 text-xl font-semibold text-surface-800 dark:text-surface-200">
            What are your plans for today?
          </p>
          <p className="mt-1.5 text-xs text-surface-500 dark:text-surface-400">
            Manage your skill exchanges, learning goals, and peer sessions in one place.
          </p>
        </div>

        {/* Dashed "+" Card */}
        <Link
          to="/app/skills/new"
          className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-surface-300 bg-white/60 p-4 text-center transition-colors hover:border-primary-400 hover:bg-primary-50/40 dark:border-surface-700 dark:bg-surface-900/60 dark:hover:border-primary-500 lg:col-span-2"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-600 text-white shadow-soft">
            <Plus className="h-5 w-5" />
          </div>
          <span className="text-xs font-semibold text-surface-700 dark:text-surface-200">
            Add Skill
          </span>
        </Link>

        {/* 3 Quick Action Cards */}
        <Link to="/app/skills" className="lg:col-span-2">
          <Card className="h-full transition-all hover:border-primary-200 hover:shadow-card">
            <CardContent className="flex h-full flex-col justify-between p-4">
              <div className="flex items-center justify-between">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-50 text-primary-600 dark:bg-primary-950/60 dark:text-primary-400">
                  <BookOpen className="h-4 w-4" />
                </div>
                <span className="text-lg font-bold text-surface-900 dark:text-white">
                  {overview.totalSkillsOffered}
                </span>
              </div>
              <div className="mt-3">
                <p className="text-sm font-semibold text-surface-900 dark:text-white">
                  Stay organized
                </p>
                <p className="mt-0.5 text-[11px] text-surface-500 dark:text-surface-400">
                  Manage your teaching skills
                </p>
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link to="/app/goals" className="lg:col-span-2">
          <Card className="h-full transition-all hover:border-primary-200 hover:shadow-card">
            <CardContent className="flex h-full flex-col justify-between p-4">
              <div className="flex items-center justify-between">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-lavender-50 text-lavender-600 dark:bg-lavender-950/60 dark:text-lavender-400">
                  <Target className="h-4 w-4" />
                </div>
                <span className="text-lg font-bold text-surface-900 dark:text-white">
                  {overview.totalLearningGoals}
                </span>
              </div>
              <div className="mt-3">
                <p className="text-sm font-semibold text-surface-900 dark:text-white">
                  Sync notes
                </p>
                <p className="mt-0.5 text-[11px] text-surface-500 dark:text-surface-400">
                  Track your learning goals
                </p>
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link to="/app/matches" className="lg:col-span-2">
          <Card className="h-full transition-all hover:border-primary-200 hover:shadow-card">
            <CardContent className="flex h-full flex-col justify-between p-4">
              <div className="flex items-center justify-between">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                  <Users className="h-4 w-4" />
                </div>
                <span className="text-lg font-bold text-surface-900 dark:text-white">
                  {smartMatches.items.length}
                </span>
              </div>
              <div className="mt-3">
                <p className="text-sm font-semibold text-surface-900 dark:text-white">
                  Collaborate
                </p>
                <p className="mt-0.5 text-[11px] text-surface-500 dark:text-surface-400">
                  Connect with peer matches
                </p>
              </div>
            </CardContent>
          </Card>
        </Link>
      </div>

      {/* ═══════════════ ROW 2: Notifications | Assignments (Exchanges) | Mini Calendar ═══════════════ */}
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {/* Column 1: Notifications Card */}
        <Card className="flex flex-col">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div className="flex items-center gap-2">
              <CardTitle>Notifications</CardTitle>
              {notifications.unreadCount > 0 && (
                <Badge variant="default" className="rounded-full text-[10px]">
                  {notifications.unreadCount}
                </Badge>
              )}
            </div>
            {notifications.unreadCount > 0 && (
              <button
                onClick={handleMarkAllRead}
                className="text-xs font-medium text-surface-500 hover:text-primary-600 dark:text-surface-400"
              >
                Clear
              </button>
            )}
          </CardHeader>
          <CardContent className="flex-1 space-y-3">
            {notifications.items.length === 0 ? (
              <EmptyState
                icon={Bell}
                title="No notifications"
                description="Upcoming session reminders, exchange requests, and messages will appear here."
                className="py-8"
              />
            ) : (
              notifications.items.slice(0, 3).map((n) => (
                <div
                  key={n.id}
                  className={cn(
                    'rounded-xl border p-3 transition-colors',
                    n.read
                      ? 'border-surface-100 bg-surface-50/50 dark:border-surface-800 dark:bg-surface-800/40'
                      : 'border-primary-100 bg-primary-50/40 dark:border-primary-900/50 dark:bg-primary-950/30',
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-surface-900 dark:text-surface-100">
                      <span
                        className={cn(
                          'h-2 w-2 rounded-full',
                          n.read ? 'bg-surface-300' : 'bg-emerald-500',
                        )}
                      />
                      {n.title}
                    </p>
                    <span className="text-[10px] text-surface-400">
                      {new Date(n.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs text-surface-600 dark:text-surface-400">
                    {n.content}
                  </p>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Column 2: Assignments / Exchange Requests Card */}
        <Card className="flex flex-col justify-between">
          <div>
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <CardTitle>Exchanges</CardTitle>
              <Link
                to="/app/requests"
                className="inline-flex items-center gap-1 text-xs font-medium text-surface-500 hover:text-primary-600 dark:text-surface-400"
              >
                <Edit3 className="h-3 w-3" />
                Edit
              </Link>
            </CardHeader>
            <CardContent className="space-y-3">
              {/* Filter Tags */}
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: 'all', label: 'All' },
                  { id: 'PENDING', label: `Pending (${overview.pendingRequests.total})` },
                  { id: 'ACCEPTED', label: `Active (${overview.activeExchanges})` },
                ].map((tag) => (
                  <button
                    key={tag.id}
                    onClick={() => setAssignmentFilter(tag.id as 'all' | 'PENDING' | 'ACCEPTED')}
                    className={cn(
                      'rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors',
                      assignmentFilter === tag.id
                        ? 'bg-primary-600 text-white'
                        : 'bg-surface-100 text-surface-600 hover:bg-surface-200 dark:bg-surface-800 dark:text-surface-300',
                    )}
                  >
                    {tag.label}
                  </button>
                ))}
              </div>

              {filteredRequests.length === 0 ? (
                <EmptyState
                  icon={ArrowLeftRight}
                  title="No exchanges in this view"
                  description="Propose a skill exchange from Smart Matches."
                  className="py-6"
                />
              ) : (
                <div className="space-y-2.5">
                  {filteredRequests.slice(0, 2).map((req) => {
                    const isSender = req.senderId === user?.id;
                    const peer = isSender ? req.receiver : req.sender;
                    const peerName = peer?.profile
                      ? `${peer.profile.firstName} ${peer.profile.lastName}`.trim()
                      : 'Student';
                    const meta = EXCHANGE_REQUEST_STATUS[req.status as ExchangeRequestStatus] || {
                      label: req.status,
                      color: 'secondary',
                    };

                    return (
                      <Link
                        key={req.id}
                        to={`/app/requests/${req.id}`}
                        className="block rounded-xl border border-surface-100 p-3 transition-colors hover:border-primary-200 dark:border-surface-800 dark:hover:border-primary-700"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs font-semibold text-surface-900 dark:text-surface-100">
                            {req.offeredSkill?.name} ↔ {req.requestedSkill?.name}
                          </p>
                          <Badge
                            variant={
                              meta.color as
                                | 'warning'
                                | 'success'
                                | 'destructive'
                                | 'secondary'
                                | 'default'
                            }
                            className="shrink-0 text-[10px]"
                          >
                            {meta.label}
                          </Badge>
                        </div>
                        <div className="mt-2 flex items-center justify-between text-[11px] text-surface-500 dark:text-surface-400">
                          <span className="flex items-center gap-1.5">
                            <Avatar src={peer?.profile?.avatar} alt={peerName} size="sm" className="h-5 w-5 text-[10px]" />
                            {peerName}
                          </span>
                          <span>{new Date(req.createdAt).toLocaleDateString()}</span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </div>

          <div className="border-t border-surface-100 px-5 py-3 dark:border-surface-800">
            <Link
              to="/app/matches"
              className="flex items-center justify-center gap-1.5 text-xs font-medium text-primary-600 hover:text-primary-700 dark:text-primary-400"
            >
              <Plus className="h-3.5 w-3.5" />
              Add new exchange
            </Link>
          </div>
        </Card>

        {/* Column 3: Mini Calendar & Upcoming Events */}
        <Card className="flex flex-col md:col-span-2 lg:col-span-1">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-sm font-semibold">{calendarMonthLabel}</CardTitle>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setWeekOffset((w) => w - 1)}
                className="rounded-lg p-1 text-surface-500 hover:bg-surface-100 dark:hover:bg-surface-800"
                aria-label="Previous week"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                onClick={() => setWeekOffset((w) => w + 1)}
                className="rounded-lg p-1 text-surface-500 hover:bg-surface-100 dark:hover:bg-surface-800"
                aria-label="Next week"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </CardHeader>
          <CardContent className="flex-1 space-y-4">
            {/* 7-day strip */}
            <div className="grid grid-cols-7 gap-1 text-center">
              {weekDays.map((day) => (
                <div
                  key={day.date.toISOString()}
                  className={cn(
                    'flex flex-col items-center rounded-xl py-1.5 text-xs',
                    day.isToday
                      ? 'bg-primary-600 text-white shadow-soft'
                      : 'text-surface-600 dark:text-surface-400',
                  )}
                >
                  <span className="text-[10px] opacity-80">{day.dayName}</span>
                  <span className="mt-0.5 font-semibold">{day.dayNum}</span>
                </div>
              ))}
            </div>

            {/* Upcoming Events List */}
            <div className="space-y-2 border-t border-surface-100 pt-3 dark:border-surface-800">
              {upcomingSessions.length === 0 ? (
                <div className="py-4 text-center">
                  <CalendarIcon className="mx-auto h-5 w-5 text-surface-300 dark:text-surface-600" />
                  <p className="mt-1.5 text-xs text-surface-400">
                    No upcoming sessions scheduled
                  </p>
                </div>
              ) : (
                upcomingSessions.slice(0, 2).map((session) => {
                  const isTeacher = session.teacherId === user?.id;
                  const other = isTeacher ? session.learner : session.teacher;
                  const otherName = other?.profile
                    ? `${other.profile.firstName} ${other.profile.lastName}`.trim()
                    : 'Peer';
                  return (
                    <Link
                      key={session.id}
                      to="/app/sessions"
                      className="flex items-center justify-between gap-2 rounded-xl bg-surface-50/80 p-2.5 transition-colors hover:bg-surface-100 dark:bg-surface-800/60 dark:hover:bg-surface-800"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="h-8 w-1 shrink-0 rounded-full bg-primary-600" />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-surface-900 dark:text-surface-100">
                            {session.skill?.name}
                          </p>
                          <p className="truncate text-[11px] text-surface-500 dark:text-surface-400">
                            {new Date(session.scheduledAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}{' '}
                            · {otherName}
                          </p>
                        </div>
                      </div>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-surface-400" />
                    </Link>
                  );
                })
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ═══════════════ ROW 3: Today's Tasks (Goals) | Highlighted Card | Progress Rings + Action Card ═══════════════ */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Today's Tasks / Learning Goals Progress */}
        <Card className="lg:col-span-5">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle>Learning Goals</CardTitle>
            <Link
              to="/app/goals"
              className="inline-flex items-center gap-1 text-xs font-medium text-surface-500 hover:text-primary-600 dark:text-surface-400"
            >
              <Edit3 className="h-3 w-3" />
              Edit
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {learningGoals.length === 0 ? (
              <EmptyState
                icon={Target}
                title="No learning goals yet"
                description="Add a learning goal to track your sessions and progress."
                action={
                  <Link to="/app/goals/new">
                    <Button size="sm" variant="outline">
                      Add Learning Goal
                    </Button>
                  </Link>
                }
                className="py-6"
              />
            ) : (
              learningGoals.slice(0, 3).map((goal) => {
                const totalGoalSessions =
                  goal.completedSessionsCount + goal.scheduledSessionsCount;
                const progressPct =
                  totalGoalSessions > 0
                    ? Math.round((goal.completedSessionsCount / totalGoalSessions) * 100)
                    : 0;

                return (
                  <div
                    key={goal.id}
                    className="flex items-center justify-between gap-4 rounded-xl border border-surface-100 p-3 dark:border-surface-800"
                  >
                    <div className="min-w-0 flex-1">
                      <Link
                        to={`/app/skills/${goal.skillId}`}
                        className="block truncate text-sm font-semibold text-surface-900 hover:text-primary-600 dark:text-surface-100"
                      >
                        {goal.skill?.name}
                      </Link>
                      <p className="mt-0.5 text-[11px] text-surface-500 dark:text-surface-400">
                        Target: {goal.desiredLevel} · {goal.completedSessionsCount} completed
                      </p>
                    </div>

                    <div className="w-28 shrink-0 space-y-1 text-right">
                      <span className="text-xs font-semibold text-surface-700 dark:text-surface-300">
                        {progressPct}%
                      </span>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-100 dark:bg-surface-800">
                        <div
                          className="h-full rounded-full bg-primary-600 transition-all"
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        {/* Highlighted Primary Card (Smart Matching / PRO style) */}
        <Card className="flex flex-col justify-between border-0 bg-primary-600 text-white shadow-elevated dark:bg-primary-700 lg:col-span-3">
          <CardContent className="flex h-full flex-col justify-between p-6">
            <div className="space-y-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15">
                <Gift className="h-5 w-5 text-white" />
              </div>
              <h3 className="text-lg font-bold text-white">Smart Skill Matches</h3>
              <p className="text-xs leading-relaxed text-primary-100">
                {smartMatches.items.length > 0
                  ? `You have ${smartMatches.items.length} compatible peer ${
                      smartMatches.items.length === 1 ? 'match' : 'matches'
                    } ready for reciprocal skill exchange.`
                  : 'Add your teaching skills and learning goals to unlock personalized peer recommendations.'}
              </p>
            </div>

            <div className="mt-6">
              <Link to="/app/matches">
                <Button className="w-full rounded-xl bg-surface-900 text-white hover:bg-surface-800 dark:bg-white dark:text-primary-700 dark:hover:bg-surface-100">
                  Find out more
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        {/* Progress Rings + Next Action Card */}
        <div className="flex flex-col gap-4 lg:col-span-4">
          {/* Two Progress Rings */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Link to="/app/profile/edit">
              <Card className="h-full transition-colors hover:border-primary-200">
                <CardContent className="flex items-center gap-3 p-4">
                  <ProgressRing
                    percentage={profileCompletion.percentage}
                    colorClass="text-emerald-500"
                  />
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-600">
                      Profile
                    </p>
                    <p className="truncate text-sm font-semibold text-surface-900 dark:text-white">
                      Completeness
                    </p>
                    <p className="text-[11px] text-surface-400">
                      {profileCompletion.completedFields}/{profileCompletion.totalFields} fields
                    </p>
                  </div>
                </CardContent>
              </Card>
            </Link>

            <Link to="/app/sessions">
              <Card className="h-full transition-colors hover:border-primary-200">
                <CardContent className="flex items-center gap-3 p-4">
                  <ProgressRing
                    percentage={sessionRate}
                    colorClass="text-primary-600"
                  />
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-primary-600">
                      Sessions
                    </p>
                    <p className="truncate text-sm font-semibold text-surface-900 dark:text-white">
                      Completion
                    </p>
                    <p className="text-[11px] text-surface-400">
                      {overview.completedSessions} completed
                    </p>
                  </div>
                </CardContent>
              </Card>
            </Link>
          </div>

          {/* Action / Invite Card (Pending Request or Upcoming Session) */}
          <Card className="flex-1">
            <CardContent className="flex h-full flex-col justify-between p-4">
              {pendingIncomingRequest ? (
                <>
                  <div>
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold text-surface-900 dark:text-white">
                        Exchange invite
                      </p>
                      <Badge variant="warning" className="text-[10px]">
                        Pending
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-surface-500 dark:text-surface-400">
                      {pendingIncomingRequest.sender?.profile?.firstName || 'A student'} wants to learn{' '}
                      <span className="font-medium text-surface-800 dark:text-surface-200">
                        {pendingIncomingRequest.requestedSkill?.name}
                      </span>{' '}
                      and offers{' '}
                      <span className="font-medium text-surface-800 dark:text-surface-200">
                        {pendingIncomingRequest.offeredSkill?.name}
                      </span>
                      .
                    </p>
                  </div>

                  <div className="mt-3 flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1 rounded-xl"
                      disabled={busyRequestId === pendingIncomingRequest.id}
                      onClick={() => handleRequestAction(pendingIncomingRequest.id, 'reject')}
                    >
                      <X className="h-3.5 w-3.5" />
                      Decline
                    </Button>
                    <Button
                      size="sm"
                      className="flex-1 rounded-xl"
                      disabled={busyRequestId === pendingIncomingRequest.id}
                      onClick={() => handleRequestAction(pendingIncomingRequest.id, 'accept')}
                    >
                      <Check className="h-3.5 w-3.5" />
                      Accept invite
                    </Button>
                  </div>
                </>
              ) : nextSession ? (
                <>
                  <div>
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold text-surface-900 dark:text-white">
                        Next session
                      </p>
                      <Link to="/app/sessions" className="text-xs text-surface-400 hover:text-primary-600">
                        Edit
                      </Link>
                    </div>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-surface-500 dark:text-surface-400">
                      <Clock className="h-3.5 w-3.5 text-primary-600" />
                      {new Date(nextSession.scheduledAt).toLocaleString()}
                    </p>
                    <p className="mt-1 text-xs font-medium text-surface-700 dark:text-surface-200">
                      {nextSession.skill?.name}
                    </p>
                  </div>
                  <div className="mt-3 flex gap-2">
                    <Link to="/app/sessions" className="flex-1">
                      <Button variant="outline" size="sm" className="w-full rounded-xl">
                        Reschedule
                      </Button>
                    </Link>
                    <Link to="/app/sessions" className="flex-1">
                      <Button size="sm" className="w-full rounded-xl">
                        View details
                      </Button>
                    </Link>
                  </div>
                </>
              ) : (
                <div className="flex h-full flex-col justify-between">
                  <div>
                    <p className="text-sm font-semibold text-surface-900 dark:text-white">
                      No pending invites
                    </p>
                    <p className="mt-1 text-xs text-surface-500 dark:text-surface-400">
                      Explore students and send a skill exchange request to get started.
                    </p>
                  </div>
                  <div className="mt-3 flex gap-2">
                    <Link to="/app/students" className="flex-1">
                      <Button variant="outline" size="sm" className="w-full rounded-xl">
                        Explore Students
                      </Button>
                    </Link>
                    <Link to="/app/matches" className="flex-1">
                      <Button size="sm" className="w-full rounded-xl">
                        Smart Matches
                      </Button>
                    </Link>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* ═══════════════ ROW 4: Skill Credits, Streak Heatmap & AI Suggestions ═══════════════ */}
      <CreditsBadgesCard />

      <ActivityHeatmapCard />

      <AiSuggestionsCard />

      {/* ═══════════════ ROW 5: Learning Activity Analytics Chart ═══════════════ */}
      <LearningActivityChart />

      {/* Send Exchange Request Dialog */}
      {requestTarget && (
        <SendRequestDialog
          open={!!requestTarget}
          onOpenChange={(open) => {
            if (!open) {
              setRequestTarget(null);
              loadDashboard();
            }
          }}
          receiver={requestTarget.receiver}
          defaultRequestedSkillId={requestTarget.defaultSkillId}
        />
      )}
    </div>
  );
}
