import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftRight, Inbox, Send, History, Check, X, Ban, CheckCircle2,
  Eye, AlertCircle, Calendar,
} from 'lucide-react';
import {
  Avatar, Badge, Button, Card, CardContent, EmptyState,
  LoadingState, Pagination, Select,
} from '@/components/ui';
import { api } from '@/lib/api';
import { useAuth } from '@/hooks/use-auth';
import { EXCHANGE_REQUEST_STATUS } from '@/lib/constants';
import { cn } from '@/lib/utils';
import type { ExchangeRequest, ExchangeRequestStatus, PaginatedResponse } from '@/types';

type BoxTab = 'all' | 'received' | 'sent' | 'history';

const TABS: { id: BoxTab; label: string; icon: React.ElementType }[] = [
  { id: 'all', label: 'All Requests', icon: ArrowLeftRight },
  { id: 'received', label: 'Received', icon: Inbox },
  { id: 'sent', label: 'Sent', icon: Send },
  { id: 'history', label: 'History', icon: History },
];

export default function ExchangeRequestsPage() {
  const { user } = useAuth();
  const [box, setBox] = useState<BoxTab>('all');
  const [status, setStatus] = useState<string>('');
  const [page, setPage] = useState(1);
  const [results, setResults] = useState<PaginatedResponse<ExchangeRequest> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [actionId, setActionId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const fetchRequests = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const params: Record<string, string> = {
        box,
        page: String(page),
        limit: '12',
      };
      if (status) params.status = status;
      const data = await api.get<PaginatedResponse<ExchangeRequest>>('/exchange-requests', params);
      setResults(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load exchange requests');
    } finally {
      setIsLoading(false);
    }
  }, [box, status, page]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const handleAction = async (
    id: string,
    action: 'accept' | 'reject' | 'cancel' | 'complete',
    successMessage: string,
  ) => {
    setActionId(id);
    setError('');
    setFeedback('');
    try {
      await api.patch(`/exchange-requests/${id}/${action}`);
      setFeedback(successMessage);
      await fetchRequests();
    } catch (err: any) {
      setError(err.message || `Failed to ${action} request`);
    } finally {
      setActionId(null);
    }
  };

  const getBadgeVariant = (reqStatus: ExchangeRequestStatus) => {
    const color = EXCHANGE_REQUEST_STATUS[reqStatus]?.color || 'secondary';
    return color as 'warning' | 'success' | 'destructive' | 'secondary' | 'default';
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold text-surface-900">Skill Exchange Requests</h1>
          <p className="mt-1 text-sm text-surface-500">
            Track incoming proposals, sent requests, and your skill exchange history.
          </p>
        </div>
        <Link to="/app/matches">
          <Button size="sm">Find Peers to Exchange</Button>
        </Link>
      </div>

      {/* Tabs & Status Filter */}
      <div className="flex flex-col gap-3 border-b border-surface-200 pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setBox(tab.id);
                setStatus('');
                setPage(1);
              }}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors',
                box === tab.id
                  ? 'bg-primary-50 text-primary-700'
                  : 'text-surface-600 hover:bg-surface-100 hover:text-surface-900',
              )}
            >
              <tab.icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          ))}
        </div>

        <Select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="w-44"
          aria-label="Filter by status"
        >
          <option value="">All statuses</option>
          <option value="PENDING">Pending</option>
          <option value="ACCEPTED">Accepted</option>
          <option value="REJECTED">Rejected</option>
          <option value="CANCELLED">Cancelled</option>
          <option value="COMPLETED">Completed</option>
        </Select>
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

      {isLoading ? (
        <LoadingState message="Loading exchange requests..." />
      ) : !results || results.data.length === 0 ? (
        <Card>
          <CardContent className="p-6">
            <EmptyState
              icon={ArrowLeftRight}
              title="No exchange requests found"
              description={
                box === 'received'
                  ? 'You have not received any skill exchange requests yet.'
                  : box === 'sent'
                  ? 'You have not sent any skill exchange requests yet.'
                  : box === 'history'
                  ? 'Completed, rejected, and cancelled exchanges will appear here.'
                  : 'Explore students or check your Smart Matches to propose your first skill exchange.'
              }
              action={
                <Link to="/app/matches">
                  <Button size="sm">View Smart Matches</Button>
                </Link>
              }
            />
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="space-y-3">
            {results.data.map((req) => {
              const isSender = req.senderId === user?.id;
              const isReceiver = req.receiverId === user?.id;
              const peer = isSender ? req.receiver : req.sender;
              const peerName = peer?.profile
                ? `${peer.profile.firstName} ${peer.profile.lastName}`.trim()
                : 'Student';
              const statusMeta = EXCHANGE_REQUEST_STATUS[req.status] || {
                label: req.status,
                color: 'secondary',
              };
              const busy = actionId === req.id;

              return (
                <Card key={req.id} className="transition-colors hover:border-surface-300">
                  <CardContent className="p-5">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                      <div className="flex items-start gap-3.5 min-w-0">
                        <Avatar src={peer?.profile?.avatar} alt={peerName} size="lg" />
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-medium uppercase tracking-wider text-surface-400">
                              {isSender ? 'Sent to' : 'Received from'}
                            </span>
                            <Link
                              to={`/app/matches/${peer?.id}`}
                              className="text-sm font-semibold text-surface-900 hover:text-primary-600"
                            >
                              {peerName}
                            </Link>
                            <Badge variant={getBadgeVariant(req.status)}>{statusMeta.label}</Badge>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 text-sm">
                            <span className="rounded-md bg-primary-50 px-2 py-0.5 text-xs font-medium text-primary-700">
                              {isSender ? 'You teach' : 'They teach'}: {req.offeredSkill?.name}
                            </span>
                            <ArrowLeftRight className="h-3.5 w-3.5 text-surface-400" />
                            <span className="rounded-md bg-lavender-50 px-2 py-0.5 text-xs font-medium text-lavender-700">
                              {isSender ? 'You learn' : 'They learn'}: {req.requestedSkill?.name}
                            </span>
                          </div>

                          {req.message && (
                            <p className="line-clamp-2 text-xs text-surface-600 leading-relaxed">
                              "{req.message}"
                            </p>
                          )}

                          <p className="flex items-center gap-1 text-[11px] text-surface-400">
                            <Calendar className="h-3 w-3" />
                            Created {new Date(req.createdAt).toLocaleDateString()}
                            {req._count?.sessions ? ` · ${req._count.sessions} session(s)` : ''}
                          </p>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {isReceiver && req.status === 'PENDING' && (
                          <>
                            <Button
                              size="sm"
                              disabled={busy}
                              onClick={() =>
                                handleAction(req.id, 'accept', 'Exchange request accepted.')
                              }
                            >
                              <Check className="h-3.5 w-3.5" />
                              Accept
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-red-600 hover:bg-red-50 hover:text-red-700"
                              disabled={busy}
                              onClick={() =>
                                handleAction(req.id, 'reject', 'Exchange request rejected.')
                              }
                            >
                              <X className="h-3.5 w-3.5" />
                              Reject
                            </Button>
                          </>
                        )}

                        {isSender && req.status === 'PENDING' && (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={busy}
                            onClick={() =>
                              handleAction(req.id, 'cancel', 'Exchange request cancelled.')
                            }
                          >
                            <Ban className="h-3.5 w-3.5" />
                            Cancel
                          </Button>
                        )}

                        {req.status === 'ACCEPTED' && (
                          <>
                            <Button
                              size="sm"
                              disabled={busy}
                              onClick={() =>
                                handleAction(req.id, 'complete', 'Exchange marked as completed!')
                              }
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Mark Completed
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={busy}
                              onClick={() =>
                                handleAction(req.id, 'cancel', 'Exchange cancelled.')
                              }
                            >
                              Cancel
                            </Button>
                          </>
                        )}

                        <Link to={`/app/requests/${req.id}`}>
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
    </div>
  );
}

