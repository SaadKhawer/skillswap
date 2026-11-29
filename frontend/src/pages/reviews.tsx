import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Star, Flag, AlertCircle, CalendarDays } from 'lucide-react';
import {
  Avatar, Badge, Button, Card, CardContent, CardHeader, CardTitle,
  EmptyState, LoadingState,
} from '@/components/ui';
import { StarRating } from '@/components/reviews/star-rating';
import { ReviewFormDialog } from '@/components/reviews/review-form-dialog';
import { ReportReviewDialog } from '@/components/reviews/report-review-dialog';
import { api } from '@/lib/api';
import { useAuth } from '@/hooks/use-auth';
import { cn } from '@/lib/utils';
import type { MyReviewsResponse, Session } from '@/types';

export default function ReviewsPage() {
  const { user } = useAuth();
  const [data, setData] = useState<MyReviewsResponse | null>(null);
  const [tab, setTab] = useState<'received' | 'given'>('received');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [reviewSession, setReviewSession] = useState<Session | null>(null);
  const [reportReviewId, setReportReviewId] = useState<string | null>(null);

  const loadReviews = useCallback(async () => {
    setError('');
    try {
      const res = await api.get<MyReviewsResponse>('/reviews/me');
      setData(res);
    } catch (err: any) {
      setError(err.message || 'Failed to load reviews');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  if (isLoading) {
    return <LoadingState message="Loading reviews..." />;
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-4xl">
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error || 'Unable to load reviews.'}
        </div>
      </div>
    );
  }

  const list = tab === 'received' ? data.received : data.given;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-surface-900 dark:text-white">
          Reviews & Ratings
        </h1>
        <p className="mt-1 text-sm text-surface-500 dark:text-surface-400">
          Feedback from completed skill exchange sessions.
        </p>
      </div>

      {/* Rating Summary Card */}
      <Card>
        <CardContent className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 dark:bg-amber-950/40">
              <Star className="h-7 w-7 fill-amber-400 text-amber-400" />
            </div>
            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-bold text-surface-900 dark:text-white">
                  {data.ratingStats.totalReviews > 0
                    ? data.ratingStats.averageRating.toFixed(1)
                    : '—'}
                </span>
                <span className="text-xs text-surface-500">/ 5.0</span>
              </div>
              <div className="mt-1 flex items-center gap-2">
                <StarRating value={data.ratingStats.averageRating} size="sm" readonly />
                <span className="text-xs text-surface-500">
                  ({data.ratingStats.totalReviews}{' '}
                  {data.ratingStats.totalReviews === 1 ? 'review' : 'reviews'})
                </span>
              </div>
            </div>
          </div>

          <div className="flex gap-6 text-center">
            <div>
              <p className="text-lg font-bold text-surface-900 dark:text-white">
                {data.received.length}
              </p>
              <p className="text-xs text-surface-500">Received</p>
            </div>
            <div>
              <p className="text-lg font-bold text-surface-900 dark:text-white">
                {data.given.length}
              </p>
              <p className="text-xs text-surface-500">Given</p>
            </div>
            <div>
              <p className="text-lg font-bold text-primary-600">
                {data.eligibleSessions.length}
              </p>
              <p className="text-xs text-surface-500">Pending Review</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Eligible Completed Sessions Awaiting Review */}
      {data.eligibleSessions.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Completed Sessions Awaiting Your Review</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {data.eligibleSessions.map((s) => {
              const partner = s.teacherId === user?.id ? s.learner : s.teacher;
              const partnerName = partner?.profile
                ? `${partner.profile.firstName} ${partner.profile.lastName}`.trim()
                : 'Partner';
              return (
                <div
                  key={s.id}
                  className="flex flex-col gap-3 rounded-xl border border-primary-100 bg-primary-50/30 p-3.5 sm:flex-row sm:items-center sm:justify-between dark:border-primary-900 dark:bg-primary-950/20"
                >
                  <div className="flex items-center gap-3">
                    <Avatar src={partner?.profile?.avatar} alt={partnerName} size="sm" />
                    <div>
                      <p className="text-sm font-semibold text-surface-900 dark:text-white">
                        {s.skill?.name} with {partnerName}
                      </p>
                      <p className="flex items-center gap-1 text-xs text-surface-500">
                        <CalendarDays className="h-3 w-3" />
                        Completed {new Date(s.endedAt || s.scheduledAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <Button size="sm" onClick={() => setReviewSession(s)}>
                    <Star className="h-3.5 w-3.5" />
                    Write Review
                  </Button>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      {/* Tabs */}
      <div className="flex gap-1.5 border-b border-surface-200 pb-3 dark:border-surface-800">
        {[
          { id: 'received', label: `Reviews Received (${data.received.length})` },
          { id: 'given', label: `Reviews Given (${data.given.length})` },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as 'received' | 'given')}
            className={cn(
              'rounded-xl px-3.5 py-1.5 text-sm font-medium transition-colors',
              tab === t.id
                ? 'bg-primary-50 text-primary-700 dark:bg-primary-950/60 dark:text-primary-300'
                : 'text-surface-600 hover:bg-surface-100 hover:text-surface-900 dark:text-surface-400',
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Reviews List */}
      {list.length === 0 ? (
        <Card>
          <CardContent className="p-6">
            <EmptyState
              icon={Star}
              title={tab === 'received' ? 'No reviews received yet' : 'No reviews given yet'}
              description="Complete skill exchange sessions to exchange verified ratings and feedback."
              action={
                <Link to="/app/sessions">
                  <Button size="sm" variant="outline">View Sessions</Button>
                </Link>
              }
            />
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {list.map((rev) => {
            const person = tab === 'received' ? rev.author : rev.target;
            const personName = person?.profile
              ? `${person.profile.firstName} ${person.profile.lastName}`.trim()
              : 'Student';

            return (
              <Card key={rev.id}>
                <CardContent className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <Avatar src={person?.profile?.avatar} alt={personName} size="md" />
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            to={`/app/matches/${person?.id}`}
                            className="text-sm font-semibold text-surface-900 hover:text-primary-600 dark:text-white"
                          >
                            {personName}
                          </Link>
                          {rev.session?.skill && (
                            <Badge variant="secondary" className="text-[11px]">
                              {rev.session.skill.name}
                            </Badge>
                          )}
                        </div>
                        <div className="mt-1 flex items-center gap-2">
                          <StarRating value={rev.rating} size="sm" readonly />
                          <span className="text-xs text-surface-400">
                            {new Date(rev.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                    </div>

                    {tab === 'received' && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-xs text-surface-400 hover:text-red-600"
                        onClick={() => setReportReviewId(rev.id)}
                      >
                        <Flag className="h-3.5 w-3.5" />
                        Report
                      </Button>
                    )}
                  </div>

                  {rev.comment && (
                    <p className="mt-3 text-sm text-surface-600 dark:text-surface-300 leading-relaxed">
                      {rev.comment}
                    </p>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <ReviewFormDialog
        open={!!reviewSession}
        onOpenChange={(open) => !open && setReviewSession(null)}
        session={reviewSession}
        onSubmitted={() => loadReviews()}
      />

      <ReportReviewDialog
        open={!!reportReviewId}
        onOpenChange={(open) => !open && setReportReviewId(null)}
        reviewId={reportReviewId}
      />
    </div>
  );
}

