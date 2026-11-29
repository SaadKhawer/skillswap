import { useEffect, useState, useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft, ArrowLeftRight, Check, X, Ban, CheckCircle2,
  Calendar, CalendarDays, MessageSquare, AlertCircle, GraduationCap,
} from 'lucide-react';
import {
  Avatar, Badge, Button, Card, CardContent, CardHeader, CardTitle,
  EmptyState, LoadingState,
} from '@/components/ui';
import { api } from '@/lib/api';
import { useAuth } from '@/hooks/use-auth';
import { EXCHANGE_REQUEST_STATUS, SESSION_STATUS } from '@/lib/constants';
import type { ExchangeRequest } from '@/types';

export default function ExchangeRequestDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [request, setRequest] = useState<ExchangeRequest | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isActing, setIsActing] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const loadRequest = useCallback(async () => {
    if (!id) return;
    try {
      const data = await api.get<ExchangeRequest>(`/exchange-requests/${id}`);
      setRequest(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load exchange request');
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadRequest();
  }, [loadRequest]);

  const handleAction = async (
    action: 'accept' | 'reject' | 'cancel' | 'complete',
    successMsg: string,
  ) => {
    if (!id) return;
    setIsActing(true);
    setError('');
    setFeedback('');
    try {
      const updated = await api.patch<ExchangeRequest>(`/exchange-requests/${id}/${action}`);
      setRequest((prev) => (prev ? { ...prev, ...updated } : updated));
      setFeedback(successMsg);
    } catch (err: any) {
      setError(err.message || `Failed to ${action} request`);
    } finally {
      setIsActing(false);
    }
  };

  if (isLoading) {
    return <LoadingState message="Loading exchange request details..." />;
  }

  if (error && !request) {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <Link
          to="/app/requests"
          className="inline-flex items-center gap-1.5 text-sm text-surface-500 hover:text-surface-700"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Exchange Requests
        </Link>
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      </div>
    );
  }

  if (!request) return null;

  const isSender = request.senderId === user?.id;
  const isReceiver = request.receiverId === user?.id;
  const peerId = isSender ? request.receiverId : request.senderId;
  const senderName = request.sender?.profile
    ? `${request.sender.profile.firstName} ${request.sender.profile.lastName}`.trim()
    : 'Sender';
  const receiverName = request.receiver?.profile
    ? `${request.receiver.profile.firstName} ${request.receiver.profile.lastName}`.trim()
    : 'Receiver';

  const statusMeta = EXCHANGE_REQUEST_STATUS[request.status] || {
    label: request.status,
    color: 'secondary',
  };
  const badgeVariant = statusMeta.color as
    | 'warning'
    | 'success'
    | 'destructive'
    | 'secondary'
    | 'default';

  const steps = [
    { label: 'Request Sent', done: true, date: request.createdAt },
    {
      label:
        request.status === 'REJECTED' || request.status === 'DECLINED'
          ? 'Rejected'
          : request.status === 'CANCELLED'
          ? 'Cancelled'
          : 'Accepted',
      done: request.status !== 'PENDING',
      date: request.respondedAt,
    },
    {
      label: 'Exchange Completed',
      done: request.status === 'COMPLETED',
      date: request.completedAt,
    },
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            to="/app/requests"
            className="inline-flex items-center gap-1.5 text-sm text-surface-500 hover:text-surface-700 mb-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Exchange Requests
          </Link>
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-bold text-surface-900">Exchange Request</h1>
            <Badge variant={badgeVariant}>{statusMeta.label}</Badge>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link to={`/app/messages?userId=${peerId}`}>
            <Button size="sm" variant="outline">
              <MessageSquare className="h-3.5 w-3.5" />
              Message
            </Button>
          </Link>
          {isReceiver && request.status === 'PENDING' && (
            <>
              <Button
                size="sm"
                disabled={isActing}
                onClick={() => handleAction('accept', 'Request accepted! You can now schedule sessions.')}
              >
                <Check className="h-3.5 w-3.5" />
                Accept Request
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="text-red-600 hover:bg-red-50 hover:text-red-700"
                disabled={isActing}
                onClick={() => handleAction('reject', 'Request rejected.')}
              >
                <X className="h-3.5 w-3.5" />
                Reject Request
              </Button>
            </>
          )}

          {isSender && request.status === 'PENDING' && (
            <Button
              size="sm"
              variant="outline"
              disabled={isActing}
              onClick={() => handleAction('cancel', 'Request cancelled.')}
            >
              <Ban className="h-3.5 w-3.5" />
              Cancel Request
            </Button>
          )}

          {request.status === 'ACCEPTED' && (
            <>
              <Link to={`/app/sessions/new?exchangeId=${request.id}`}>
                <Button size="sm" variant="outline">
                  <CalendarDays className="h-3.5 w-3.5" />
                  Schedule Session
                </Button>
              </Link>
              <Button
                size="sm"
                disabled={isActing}
                onClick={() => handleAction('complete', 'Exchange marked as completed!')}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Mark Completed
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={isActing}
                onClick={() => handleAction('cancel', 'Exchange cancelled.')}
              >
                Cancel Exchange
              </Button>
            </>
          )}
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {feedback && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-700">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {feedback}
        </div>
      )}

      {/* Status Timeline */}
      <Card>
        <CardHeader>
          <CardTitle>Status Tracker</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-3">
            {steps.map((step, idx) => (
              <div
                key={idx}
                className={`rounded-lg border p-3 ${
                  step.done
                    ? 'border-primary-200 bg-primary-50/40'
                    : 'border-surface-100 bg-surface-50/50'
                }`}
              >
                <p className="text-xs font-semibold text-surface-900">
                  {idx + 1}. {step.label}
                </p>
                <p className="mt-1 text-[11px] text-surface-500">
                  {step.date
                    ? new Date(step.date).toLocaleString()
                    : step.done
                    ? 'Completed'
                    : 'Pending'}
                </p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Skill Swap Details */}
      <Card>
        <CardHeader>
          <CardTitle>Skill Exchange Summary</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
            {/* Sender */}
            <div className="rounded-xl border border-surface-100 p-4 space-y-2">
              <div className="flex items-center gap-3">
                <Avatar src={request.sender?.profile?.avatar} alt={senderName} size="md" />
                <div>
                  <p className="text-xs text-surface-400">
                    {isSender ? 'You (Sender)' : 'Sender'}
                  </p>
                  <Link
                    to={`/app/matches/${request.senderId}`}
                    className="text-sm font-semibold text-surface-900 hover:text-primary-600"
                  >
                    {senderName}
                  </Link>
                  {request.sender?.profile?.university && (
                    <p className="flex items-center gap-1 text-xs text-surface-500">
                      <GraduationCap className="h-3 w-3" />
                      {request.sender.profile.university}
                    </p>
                  )}
                </div>
              </div>
              <div className="pt-1">
                <p className="text-[11px] font-medium uppercase text-surface-400">Offers to Teach</p>
                <Link
                  to={`/app/skills/${request.offeredSkillId}`}
                  className="text-sm font-medium text-primary-700 hover:underline"
                >
                  {request.offeredSkill?.name}
                </Link>
              </div>
            </div>

            <div className="flex justify-center">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-surface-100">
                <ArrowLeftRight className="h-4 w-4 text-surface-500" />
              </div>
            </div>

            {/* Receiver */}
            <div className="rounded-xl border border-surface-100 p-4 space-y-2">
              <div className="flex items-center gap-3">
                <Avatar src={request.receiver?.profile?.avatar} alt={receiverName} size="md" />
                <div>
                  <p className="text-xs text-surface-400">
                    {isReceiver ? 'You (Recipient)' : 'Recipient'}
                  </p>
                  <Link
                    to={`/app/matches/${request.receiverId}`}
                    className="text-sm font-semibold text-surface-900 hover:text-primary-600"
                  >
                    {receiverName}
                  </Link>
                  {request.receiver?.profile?.university && (
                    <p className="flex items-center gap-1 text-xs text-surface-500">
                      <GraduationCap className="h-3 w-3" />
                      {request.receiver.profile.university}
                    </p>
                  )}
                </div>
              </div>
              <div className="pt-1">
                <p className="text-[11px] font-medium uppercase text-surface-400">Offers to Teach</p>
                <Link
                  to={`/app/skills/${request.requestedSkillId}`}
                  className="text-sm font-medium text-lavender-700 hover:underline"
                >
                  {request.requestedSkill?.name}
                </Link>
              </div>
            </div>
          </div>

          {request.message && (
            <div className="rounded-lg border border-surface-100 bg-surface-50/50 p-4">
              <p className="mb-1 flex items-center gap-1.5 text-xs font-medium text-surface-500">
                <MessageSquare className="h-3.5 w-3.5" />
                Introductory Message
              </p>
              <p className="text-sm text-surface-700 leading-relaxed">{request.message}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Linked Sessions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-primary-600" />
            Scheduled Sessions ({request.sessions?.length ?? 0})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {!request.sessions || request.sessions.length === 0 ? (
            <EmptyState
              icon={Calendar}
              title="No sessions scheduled yet"
              description={
                request.status === 'ACCEPTED'
                  ? 'This exchange is accepted. You can schedule learning sessions once the Sessions module is connected.'
                  : 'Sessions can be scheduled once the exchange request is accepted.'
              }
              className="py-6"
            />
          ) : (
            <div className="space-y-2.5">
              {request.sessions.map((s) => (
                <Link
                  key={s.id}
                  to={`/app/sessions/${s.id}`}
                  className="flex items-center justify-between rounded-lg border border-surface-100 p-3 hover:border-primary-200 dark:border-surface-800"
                >
                  <div>
                    <p className="text-sm font-medium text-surface-900 dark:text-white">{s.skill?.name}</p>
                    <p className="text-xs text-surface-500">
                      {new Date(s.scheduledAt).toLocaleString()}
                      {s.location ? ` · ${s.location}` : ''}
                    </p>
                  </div>
                  <Badge variant="secondary">
                    {SESSION_STATUS[s.status]?.label || s.status}
                  </Badge>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

