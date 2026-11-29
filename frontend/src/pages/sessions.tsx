import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarDays, Plus, Video, MapPin, Clock, CheckCircle2,
  X, Eye, CalendarClock, Star, AlertCircle,
} from 'lucide-react';
import {
  Avatar, Badge, Button, Card, CardContent, EmptyState,
  LoadingState, Pagination,
} from '@/components/ui';
import { ReviewFormDialog } from '@/components/reviews/review-form-dialog';
import { api } from '@/lib/api';
import { useAuth } from '@/hooks/use-auth';
import { SESSION_STATUS } from '@/lib/constants';
import { cn } from '@/lib/utils';
import type { PaginatedResponse, Session } from '@/types';

type ViewTab = 'upcoming' | 'completed' | 'cancelled' | 'all';

const TABS: { id: ViewTab; label: string }[] = [
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'completed', label: 'Completed' },
  { id: 'cancelled', label: 'Cancelled' },
  { id: 'all', label: 'All Sessions' },
];

export default function SessionsPage() {
  const { user } = useAuth();
  const [view, setView] = useState<ViewTab>('upcoming');
  const [page, setPage] = useState(1);
  const [results, setResults] = useState<PaginatedResponse<Session> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [reviewSession, setReviewSession] = useState<Session | null>(null);

  const fetchSessions = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const data = await api.get<PaginatedResponse<Session>>('/sessions', {
        view,
        page: String(page),
        limit: '12',
      });
      setResults(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load sessions');
    } finally {
      setIsLoading(false);
    }
  }, [view, page]);

  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);

  const handleAction = async (
    id: string,
    action: 'complete' | 'cancel',
    successMsg: string,
  ) => {
    setBusyId(id);
    setError('');
    setFeedback('');
    try {
      await api.patch(`/sessions/${id}/${action}`);
      setFeedback(successMsg);
      await fetchSessions();
    } catch (err: any) {
      setError(err.message || `Failed to ${action} session`);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold text-surface-900 dark:text-white">
            Sessions
          </h1>
          <p className="mt-1 text-sm text-surface-500 dark:text-surface-400">
            Schedule, manage, and track your teaching and learning sessions.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link to="/app/reviews">
            <Button variant="outline" size="sm">
              <Star className="h-3.5 w-3.5" />
              Reviews
            </Button>
          </Link>
          <Link to="/app/sessions/new">
            <Button size="sm">
              <Plus className="h-4 w-4" />
              Schedule Session
            </Button>
          </Link>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-surface-200 pb-3 dark:border-surface-800">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => {
              setView(t.id);
              setPage(1);
            }}
            className={cn(
              'rounded-xl px-3.5 py-1.5 text-sm font-medium transition-colors',
              view === t.id
                ? 'bg-primary-50 text-primary-700 dark:bg-primary-950/60 dark:text-primary-300'
                : 'text-surface-600 hover:bg-surface-100 hover:text-surface-900 dark:text-surface-400 dark:hover:bg-surface-800',
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {feedback && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-700">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {feedback}
        </div>
      )}

      {isLoading ? (
        <LoadingState message="Loading sessions..." />
      ) : !results || results.data.length === 0 ? (
        <Card>
          <CardContent className="p-6">
            <EmptyState
              icon={CalendarDays}
              title={`No ${view === 'all' ? '' : view + ' '}sessions`}
              description="Accepted skill exchanges can be scheduled into upcoming learning or teaching sessions."
              action={
                <Link to="/app/sessions/new">
                  <Button size="sm">
                    <Plus className="h-4 w-4" />
                    Schedule a session
                  </Button>
                </Link>
              }
            />
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="space-y-3">
            {results.data.map((session) => {
              const isTeacher = session.teacherId === user?.id;
              const partner = isTeacher ? session.learner : session.teacher;
              const partnerName = partner?.profile
                ? `${partner.profile.firstName} ${partner.profile.lastName}`.trim()
                : 'Student';
              const sMeta = SESSION_STATUS[session.status] || {
                label: session.status,
                color: 'secondary',
              };
              const alreadyReviewed = (session.reviews ?? []).some(
                (r) => r.authorId === user?.id,
              );
              const busy = busyId === session.id;

              return (
                <Card key={session.id} className="transition-colors hover:border-surface-300">
                  <CardContent className="p-5">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                      <div className="flex items-start gap-3.5 min-w-0">
                        <Avatar src={partner?.profile?.avatar} alt={partnerName} size="lg" />
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              to={`/app/sessions/${session.id}`}
                              className="text-base font-semibold text-surface-900 hover:text-primary-600 dark:text-white"
                            >
                              {session.skill?.name}
                            </Link>
                            <Badge variant={sMeta.color as any}>{sMeta.label}</Badge>
                            <Badge variant="outline" className="text-[11px]">
                              {isTeacher ? 'Teaching' : 'Learning'}
                            </Badge>
                          </div>

                          <p className="text-xs text-surface-500 dark:text-surface-400">
                            With{' '}
                            <Link
                              to={`/app/matches/${partner?.id}`}
                              className="font-medium text-surface-700 hover:underline dark:text-surface-200"
                            >
                              {partnerName}
                            </Link>
                          </p>

                          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-surface-600 dark:text-surface-400">
                            <span className="inline-flex items-center gap-1">
                              <CalendarDays className="h-3.5 w-3.5 text-surface-400" />
                              {new Date(session.scheduledAt).toLocaleString()}
                            </span>
                            {session.duration && (
                              <span className="inline-flex items-center gap-1">
                                <Clock className="h-3.5 w-3.5 text-surface-400" />
                                {session.duration} min
                              </span>
                            )}
                            <span className="inline-flex items-center gap-1">
                              {session.mode === 'ONLINE' ? (
                                <>
                                  <Video className="h-3.5 w-3.5 text-primary-500" />
                                  Online
                                </>
                              ) : (
                                <>
                                  <MapPin className="h-3.5 w-3.5 text-emerald-500" />
                                  {session.location || 'In-person'}
                                </>
                              )}
                            </span>
                          </div>

                          {session.notes && (
                            <p className="line-clamp-1 text-xs text-surface-500 dark:text-surface-400">
                              {session.notes}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {session.mode === 'ONLINE' &&
                          session.meetingLink &&
                          (session.status === 'SCHEDULED' || session.status === 'IN_PROGRESS') && (
                            <Link to={`/app/sessions/${session.id}?join=1`}>
                              <Button size="sm" variant="secondary">
                                <Video className="h-3.5 w-3.5 text-primary-600" />
                                Join Call
                              </Button>
                            </Link>
                          )}
                        {session.status === 'SCHEDULED' && (
                          <>
                            <Button
                              size="sm"
                              disabled={busy}
                              onClick={() =>
                                handleAction(
                                  session.id,
                                  'complete',
                                  'Session marked as completed!',
                                )
                              }
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Mark Completed
                            </Button>
                            <Link to={`/app/sessions/${session.id}/reschedule`}>
                              <Button size="sm" variant="outline" disabled={busy}>
                                <CalendarClock className="h-3.5 w-3.5" />
                                Reschedule
                              </Button>
                            </Link>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-red-600 hover:bg-red-50"
                              disabled={busy}
                              onClick={() =>
                                handleAction(session.id, 'cancel', 'Session cancelled.')
                              }
                            >
                              <X className="h-3.5 w-3.5" />
                              Cancel
                            </Button>
                          </>
                        )}

                        {session.status === 'COMPLETED' && !alreadyReviewed && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setReviewSession(session)}
                          >
                            <Star className="h-3.5 w-3.5 text-amber-500" />
                            Leave Review
                          </Button>
                        )}

                        <Link to={`/app/sessions/${session.id}`}>
                          <Button size="sm" variant="ghost">
                            <Eye className="h-3.5 w-3.5" />
                            Details
                          </Button>
                        </Link>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <Pagination
            page={results.page}
            totalPages={results.totalPages}
            total={results.total}
            onPageChange={setPage}
          />
        </>
      )}

      <ReviewFormDialog
        open={!!reviewSession}
        onOpenChange={(open) => !open && setReviewSession(null)}
        session={reviewSession}
        onSubmitted={() => fetchSessions()}
      />
    </div>
  );
}
