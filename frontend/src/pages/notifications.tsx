import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Check, CheckCheck, AlertCircle, ExternalLink } from 'lucide-react';
import {
  Badge, Button, Card, CardContent, EmptyState, LoadingState, Pagination,
} from '@/components/ui';
import { api } from '@/lib/api';
import { useSocket } from '@/hooks/use-socket';
import { cn } from '@/lib/utils';
import type { Notification, NotificationsPageResponse } from '@/types';

export default function NotificationsPage() {
  const { socket } = useSocket();
  const [results, setResults] = useState<NotificationsPageResponse | null>(null);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchNotifications = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const data = await api.get<NotificationsPageResponse>('/notifications', {
        unreadOnly: String(unreadOnly),
        page: String(page),
        limit: '15',
      });
      setResults(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load notifications');
    } finally {
      setIsLoading(false);
    }
  }, [unreadOnly, page]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  useEffect(() => {
    if (!socket) return;
    const onNew = (notif: Notification) => {
      setResults((prev) =>
        prev
          ? {
              ...prev,
              data: [notif, ...prev.data],
              total: prev.total + 1,
              unreadCount: prev.unreadCount + 1,
            }
          : prev,
      );
    };
    socket.on('notification:new', onNew);
    return () => {
      socket.off('notification:new', onNew);
    };
  }, [socket]);

  const markRead = async (id: string) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setResults((prev) =>
        prev
          ? {
              ...prev,
              data: prev.data.map((n) => (n.id === id ? { ...n, read: true } : n)),
              unreadCount: Math.max(0, prev.unreadCount - 1),
            }
          : prev,
      );
    } catch (err: any) {
      setError(err.message || 'Failed to mark notification as read');
    }
  };

  const markAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setResults((prev) =>
        prev
          ? {
              ...prev,
              data: prev.data.map((n) => ({ ...n, read: true })),
              unreadCount: 0,
            }
          : prev,
      );
    } catch (err: any) {
      setError(err.message || 'Failed to mark all as read');
    }
  };

  const getReferenceLink = (n: Notification) => {
    if (!n.referenceId) return null;
    if (n.referenceType === 'EXCHANGE_REQUEST') return `/app/requests/${n.referenceId}`;
    if (n.referenceType === 'CONVERSATION') return '/app/messages';
    if (n.referenceType === 'SESSION') return '/app/sessions';
    return null;
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-semibold text-surface-900 dark:text-white">
              Notifications
            </h1>
            {results && results.unreadCount > 0 && (
              <Badge variant="default">{results.unreadCount} unread</Badge>
            )}
          </div>
          <p className="mt-1 text-sm text-surface-500 dark:text-surface-400">
            Stay updated on exchange requests, messages, sessions, and reviews.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-xl border border-surface-200 bg-surface-50 p-0.5 dark:border-surface-700 dark:bg-surface-800">
            <button
              onClick={() => {
                setUnreadOnly(false);
                setPage(1);
              }}
              className={cn(
                'rounded-lg px-3 py-1 text-xs font-medium transition-colors',
                !unreadOnly
                  ? 'bg-white text-surface-900 shadow-soft dark:bg-surface-900 dark:text-white'
                  : 'text-surface-500 hover:text-surface-900',
              )}
            >
              All
            </button>
            <button
              onClick={() => {
                setUnreadOnly(true);
                setPage(1);
              }}
              className={cn(
                'rounded-lg px-3 py-1 text-xs font-medium transition-colors',
                unreadOnly
                  ? 'bg-white text-surface-900 shadow-soft dark:bg-surface-900 dark:text-white'
                  : 'text-surface-500 hover:text-surface-900',
              )}
            >
              Unread
            </button>
          </div>

          {results && results.unreadCount > 0 && (
            <Button variant="outline" size="sm" onClick={markAllRead}>
              <CheckCheck className="h-3.5 w-3.5" />
              Mark all read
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

      {isLoading ? (
        <LoadingState message="Loading notifications..." />
      ) : !results || results.data.length === 0 ? (
        <Card>
          <CardContent className="p-6">
            <EmptyState
              icon={Bell}
              title={unreadOnly ? 'No unread notifications' : 'No notifications yet'}
              description="When you receive exchange requests, messages, session updates, or reviews, they will appear here."
            />
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="space-y-2.5">
            {results.data.map((n) => {
              const link = getReferenceLink(n);
              return (
                <Card
                  key={n.id}
                  className={cn(
                    'transition-colors',
                    !n.read && 'border-primary-200 bg-primary-50/30 dark:border-primary-800 dark:bg-primary-950/20',
                  )}
                >
                  <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        {!n.read && (
                          <span className="h-2 w-2 shrink-0 rounded-full bg-primary-600" />
                        )}
                        <p className="text-sm font-semibold text-surface-900 dark:text-white">
                          {n.title}
                        </p>
                      </div>
                      <p className="text-xs text-surface-600 dark:text-surface-400">
                        {n.content}
                      </p>
                      <p className="text-[11px] text-surface-400">
                        {new Date(n.createdAt).toLocaleString()}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {link && (
                        <Link to={link}>
                          <Button variant="outline" size="sm">
                            <ExternalLink className="h-3.5 w-3.5" />
                            View
                          </Button>
                        </Link>
                      )}
                      {!n.read && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-primary-600"
                          onClick={() => markRead(n.id)}
                        >
                          <Check className="h-3.5 w-3.5" />
                          Mark read
                        </Button>
                      )}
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

