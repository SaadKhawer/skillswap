import { useEffect, useState, useCallback } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft, CalendarDays, CalendarPlus, Clock, Video, MapPin,
  CheckCircle2, CalendarClock, X, Star, AlertCircle, Flag,
} from 'lucide-react';
import {
  Avatar, Badge, Button, Card, CardContent, CardHeader, CardTitle,
  EmptyState, LoadingState,
} from '@/components/ui';
import { JitsiRoomSection } from '@/components/sessions/jitsi-room';
import { CollaborativePad } from '@/components/sessions/collaborative-pad';
import { WhiteboardPad } from '@/components/sessions/whiteboard-pad';
import { SessionResourcesCard } from '@/components/sessions/session-resources';
import { SessionStudyGuideCard } from '@/components/sessions/session-study-guide';
import { StarRating } from '@/components/reviews/star-rating';
import { ReviewFormDialog } from '@/components/reviews/review-form-dialog';
import { ReportReviewDialog } from '@/components/reviews/report-review-dialog';
import { api } from '@/lib/api';
import { useAuth } from '@/hooks/use-auth';
import { SESSION_STATUS } from '@/lib/constants';
import type { Session } from '@/types';

export default function SessionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const autoJoin = searchParams.get('join') === '1';
  const { user, refreshUser } = useAuth();
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isActing, setIsActing] = useState(false);
  const [isGeneratingRoom, setIsGeneratingRoom] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [reportReviewId, setReportReviewId] = useState<string | null>(null);

  const loadSession = useCallback(async () => {
    if (!id) return;
    try {
      const data = await api.get<Session>(`/sessions/${id}`);
      setSession(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load session');
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  const handleAction = async (action: 'complete' | 'cancel', msg: string) => {
    if (!id) return;
    setIsActing(true);
    setError('');
    setFeedback('');
    try {
      const updated = await api.patch<Session>(`/sessions/${id}/${action}`);
      setSession(updated);
      if (action === 'complete') {
        await refreshUser();
      }
      setFeedback(msg);
    } catch (err: any) {
      setError(err.message || `Failed to ${action} session`);
    } finally {
      setIsActing(false);
    }
  };

  const handleGenerateRoom = async () => {
    if (!id) return;
    setIsGeneratingRoom(true);
    setError('');
    setFeedback('');
    try {
      const updated = await api.post<Session>(`/sessions/${id}/meeting-room`);
      setSession(updated);
      setFeedback('Jitsi Meet video room created! Both participants can now join.');
    } catch (err: any) {
      setError(err.message || 'Failed to generate Jitsi video room');
    } finally {
      setIsGeneratingRoom(false);
    }
  };

  const handleDownloadCalendar = async () => {
    if (!id) return;
    try {
      const token = localStorage.getItem('skillswap_token');
      const baseUrl = import.meta.env.VITE_API_URL || '/api';
      const response = await fetch(`${baseUrl}/sessions/${id}/calendar.ics`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!response.ok) throw new Error('Could not export calendar event');
      const icsText = await response.text();
      const blob = new Blob([icsText], { type: 'text/calendar;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `skillswap-session-${id.slice(0, 8)}.ics`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      setError(err.message || 'Failed to download .ics invite');
    }
  };

  if (isLoading) {
    return <LoadingState message="Loading session details..." />;
  }

  if (error && !session) {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <Link
          to="/app/sessions"
          className="inline-flex items-center gap-1.5 text-sm text-surface-500 hover:text-surface-700"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Sessions
        </Link>
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      </div>
    );
  }

  if (!session) return null;

  const isTeacher = session.teacherId === user?.id;
  const teacherName = session.teacher?.profile
    ? `${session.teacher.profile.firstName} ${session.teacher.profile.lastName}`.trim()
    : 'Teacher';
  const learnerName = session.learner?.profile
    ? `${session.learner.profile.firstName} ${session.learner.profile.lastName}`.trim()
    : 'Learner';
  const sMeta = SESSION_STATUS[session.status] || { label: session.status, color: 'secondary' };
  const reviews = session.reviews ?? [];
  const hasReviewed = reviews.some((r) => r.authorId === user?.id);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            to="/app/sessions"
            className="inline-flex items-center gap-1.5 text-sm text-surface-500 hover:text-surface-700 mb-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Sessions
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-bold text-surface-900 dark:text-white">
              {session.skill?.name} Session
            </h1>
            <Badge variant={sMeta.color as any}>{sMeta.label}</Badge>
            <Badge variant="outline">{isTeacher ? 'You are Teaching' : 'You are Learning'}</Badge>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={handleDownloadCalendar}>
            <CalendarPlus className="h-3.5 w-3.5" />
            Add to Calendar (.ics)
          </Button>
          {session.status === 'SCHEDULED' && (
            <>
              <Button
                size="sm"
                disabled={isActing}
                onClick={() => handleAction('complete', 'Session marked as completed!')}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Mark Completed
              </Button>
              <Link to={`/app/sessions/${session.id}/reschedule`}>
                <Button size="sm" variant="outline" disabled={isActing}>
                  <CalendarClock className="h-3.5 w-3.5" />
                  Reschedule
                </Button>
              </Link>
              <Button
                size="sm"
                variant="outline"
                className="text-red-600 hover:bg-red-50"
                disabled={isActing}
                onClick={() => handleAction('cancel', 'Session cancelled.')}
              >
                <X className="h-3.5 w-3.5" />
                Cancel
              </Button>
            </>
          )}

          {session.status === 'COMPLETED' && !hasReviewed && (
            <Button size="sm" onClick={() => setReviewModalOpen(true)}>
              <Star className="h-3.5 w-3.5" />
              Leave Review
            </Button>
          )}
        </div>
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

      {/* Session Info Card */}
      <Card>
        <CardHeader>
          <CardTitle>Schedule & Format</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-surface-100 p-3 dark:border-surface-800">
              <p className="flex items-center gap-1.5 text-xs text-surface-500">
                <CalendarDays className="h-3.5 w-3.5 text-primary-600" />
                Date & Time
              </p>
              <p className="mt-1 text-sm font-semibold text-surface-900 dark:text-white">
                {new Date(session.scheduledAt).toLocaleString()}
              </p>
            </div>

            <div className="rounded-xl border border-surface-100 p-3 dark:border-surface-800">
              <p className="flex items-center gap-1.5 text-xs text-surface-500">
                <Clock className="h-3.5 w-3.5 text-primary-600" />
                Duration
              </p>
              <p className="mt-1 text-sm font-semibold text-surface-900 dark:text-white">
                {session.duration ? `${session.duration} minutes` : 'Not specified'}
              </p>
            </div>

            <div className="rounded-xl border border-surface-100 p-3 dark:border-surface-800">
              <p className="flex items-center gap-1.5 text-xs text-surface-500">
                {session.mode === 'ONLINE' ? (
                  <Video className="h-3.5 w-3.5 text-primary-600" />
                ) : (
                  <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                )}
                Mode & Location
              </p>
              <p className="mt-1 text-sm font-semibold text-surface-900 dark:text-white">
                {session.mode === 'ONLINE' ? 'Online' : session.location || 'In-Person'}
              </p>
            </div>
          </div>

          {session.mode === 'ONLINE' && (
            <JitsiRoomSection
              meetingLink={session.meetingLink}
              meetingRoom={session.meetingRoom}
              skillName={session.skill?.name}
              displayName={
                user?.profile
                  ? `${user.profile.firstName} ${user.profile.lastName}`.trim()
                  : user?.email
              }
              autoOpen={autoJoin}
              canJoin={session.status === 'SCHEDULED' || session.status === 'IN_PROGRESS'}
              canGenerate={session.status === 'SCHEDULED' || session.status === 'IN_PROGRESS'}
              isGenerating={isGeneratingRoom}
              onGenerateRoom={handleGenerateRoom}
            />
          )}

          {session.notes && (
            <div className="rounded-xl border border-surface-100 bg-surface-50/50 p-3 dark:border-surface-800 dark:bg-surface-800/40">
              <p className="text-xs font-medium text-surface-500">Session Notes</p>
              <p className="mt-1 text-sm text-surface-700 dark:text-surface-300">
                {session.notes}
              </p>
            </div>
          )}

          {/* Participants */}
          <div className="grid gap-4 pt-2 sm:grid-cols-2">
            <div className="flex items-center gap-3 rounded-xl border border-surface-100 p-3 dark:border-surface-800">
              <Avatar src={session.teacher?.profile?.avatar} alt={teacherName} size="md" />
              <div>
                <p className="text-[11px] uppercase tracking-wider text-surface-400">Teacher</p>
                <Link
                  to={`/app/matches/${session.teacherId}`}
                  className="text-sm font-semibold text-surface-900 hover:text-primary-600 dark:text-white"
                >
                  {teacherName}
                </Link>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-surface-100 p-3 dark:border-surface-800">
              <Avatar src={session.learner?.profile?.avatar} alt={learnerName} size="md" />
              <div>
                <p className="text-[11px] uppercase tracking-wider text-surface-400">Learner</p>
                <Link
                  to={`/app/matches/${session.learnerId}`}
                  className="text-sm font-semibold text-surface-900 hover:text-primary-600 dark:text-white"
                >
                  {learnerName}
                </Link>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Real-time Collaborative Notes & Code Pad */}
      <CollaborativePad
        sessionId={session.id}
        initialNotes={session.collaborativeNotes}
        initialLanguage={session.notesLanguage}
        initialUpdatedAt={session.notesUpdatedAt}
      />

      {/* Real-time Collaborative Whiteboard */}
      <WhiteboardPad
        sessionId={session.id}
        initialStrokes={session.whiteboardData}
      />

      {/* Session Study Vault */}
      <SessionResourcesCard
        sessionId={session.id}
        initialResources={session.resources}
        onUpdated={loadSession}
      />

      {/* AI Post-Session Study Guide & Interactive Quiz */}
      <SessionStudyGuideCard
        sessionId={session.id}
        initialGuide={session.studyGuide}
      />

      {/* Reviews Section */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Star className="h-4 w-4 text-amber-500" />
            Session Reviews ({reviews.length})
          </CardTitle>
          {session.status === 'COMPLETED' && !hasReviewed && (
            <Button size="sm" variant="outline" onClick={() => setReviewModalOpen(true)}>
              Write Review
            </Button>
          )}
        </CardHeader>
        <CardContent>
          {reviews.length === 0 ? (
            <EmptyState
              icon={Star}
              title="No reviews yet"
              description={
                session.status === 'COMPLETED'
                  ? 'Leave a rating and comment for your exchange partner.'
                  : 'Reviews can be submitted once the session is marked completed.'
              }
              className="py-6"
            />
          ) : (
            <div className="space-y-3">
              {reviews.map((rev) => {
                const authorName = rev.author?.profile
                  ? `${rev.author.profile.firstName} ${rev.author.profile.lastName}`.trim()
                  : 'Student';
                const canReport = rev.authorId !== user?.id;

                return (
                  <div
                    key={rev.id}
                    className="rounded-xl border border-surface-100 p-4 dark:border-surface-800"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <Avatar src={rev.author?.profile?.avatar} alt={authorName} size="sm" />
                        <div>
                          <p className="text-xs font-semibold text-surface-900 dark:text-white">
                            {authorName}
                          </p>
                          <div className="mt-0.5 flex items-center gap-2">
                            <StarRating value={rev.rating} size="sm" readonly />
                            <span className="text-[11px] text-surface-400">
                              {new Date(rev.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                      </div>

                      {canReport && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-xs text-surface-400 hover:text-red-600"
                          onClick={() => setReportReviewId(rev.id)}
                        >
                          <Flag className="h-3 w-3" />
                          Report
                        </Button>
                      )}
                    </div>

                    {rev.comment && (
                      <p className="mt-2.5 text-sm text-surface-600 dark:text-surface-300">
                        {rev.comment}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <ReviewFormDialog
        open={reviewModalOpen}
        onOpenChange={setReviewModalOpen}
        session={session}
        onSubmitted={() => loadSession()}
      />

      <ReportReviewDialog
        open={!!reportReviewId}
        onOpenChange={(open) => !open && setReportReviewId(null)}
        reviewId={reportReviewId}
      />
    </div>
  );
}

