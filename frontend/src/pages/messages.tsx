import { useEffect, useState, useRef, useCallback } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  MessageSquare, Send, Search, ArrowLeft, Check, CheckCheck,
  AlertCircle, Wifi, WifiOff, Flag,
} from 'lucide-react';
import {
  Avatar, Badge, Button, Card, EmptyState, LoadingState,
} from '@/components/ui';
import { ReportUserDialog } from '@/components/reports/report-user-dialog';
import { api } from '@/lib/api';
import { useAuth } from '@/hooks/use-auth';
import { useSocket } from '@/hooks/use-socket';
import { cn } from '@/lib/utils';
import type { ConversationListItem, Message, MessagesPageResponse } from '@/types';

const URL_REGEX = /(https?:\/\/[^\s<]+)/g;

function renderMessageContent(text: string, isOwn: boolean) {
  const parts = text.split(URL_REGEX);
  return parts.map((part, idx) => {
    if (URL_REGEX.test(part)) {
      URL_REGEX.lastIndex = 0;
      return (
        <a
          key={idx}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(
            'underline break-all',
            isOwn ? 'text-primary-100 hover:text-white' : 'text-primary-600 hover:text-primary-700',
          )}
        >
          {part}
        </a>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

export default function MessagesPage() {
  const { user } = useAuth();
  const { socket, isConnected, onlineUsers } = useSocket();
  const [searchParams, setSearchParams] = useSearchParams();

  const [conversations, setConversations] = useState<ConversationListItem[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [otherLastReadAt, setOtherLastReadAt] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [composerText, setComposerText] = useState('');
  const [typingUserId, setTypingUserId] = useState<string | null>(null);

  const [isLoadingConvs, setIsLoadingConvs] = useState(true);
  const [isLoadingMsgs, setIsLoadingMsgs] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState('');
  const [reportOpen, setReportOpen] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const loadConversations = useCallback(async () => {
    try {
      const list = await api.get<ConversationListItem[]>('/conversations');
      setConversations(list);
      return list;
    } catch (err: any) {
      setError(err.message || 'Failed to load conversations');
      return [];
    } finally {
      setIsLoadingConvs(false);
    }
  }, []);

  // Initial load + handle ?userId= deep link from Exchange Requests
  useEffect(() => {
    const targetUserId = searchParams.get('userId');
    const init = async () => {
      const list = await loadConversations();
      if (targetUserId) {
        try {
          const conv = await api.post<ConversationListItem>('/conversations', {
            participantId: targetUserId,
          });
          setConversations((prev) =>
            prev.some((c) => c.id === conv.id) ? prev : [conv, ...prev],
          );
          setActiveId(conv.id);
          setSearchParams({}, { replace: true });
        } catch (err: any) {
          setError(err.message || 'Unable to open conversation with this student');
        }
      } else if (list.length > 0 && !activeId && window.innerWidth >= 768) {
        setActiveId(list[0].id);
      }
    };
    init();
  }, []);

  // Load messages when active conversation changes
  useEffect(() => {
    if (!activeId) return;
    let mounted = true;
    setIsLoadingMsgs(true);
    setError('');
    setTypingUserId(null);

    api
      .get<MessagesPageResponse>(`/conversations/${activeId}/messages`)
      .then((res) => {
        if (!mounted) return;
        setMessages(res.data);
        setOtherLastReadAt(res.otherLastReadAt);
        setTimeout(scrollToBottom, 50);

        // Mark as read
        api.patch(`/conversations/${activeId}/read`).catch(() => {});
        socket?.emit('conversation:join', { conversationId: activeId });
        socket?.emit('conversation:read', { conversationId: activeId });
        setConversations((prev) =>
          prev.map((c) => (c.id === activeId ? { ...c, unreadCount: 0 } : c)),
        );
      })
      .catch((err: any) => {
        if (mounted) setError(err.message || 'Failed to load messages');
      })
      .finally(() => {
        if (mounted) setIsLoadingMsgs(false);
      });

    return () => {
      mounted = false;
    };
  }, [activeId, socket]);

  // Re-join active conversation room on reconnect
  useEffect(() => {
    if (isConnected && activeId && socket) {
      socket.emit('conversation:join', { conversationId: activeId });
    }
  }, [isConnected, activeId, socket]);

  // Listen for real-time Socket.IO events
  useEffect(() => {
    if (!socket) return;

    const handleNewMessage = (msg: Message) => {
      // Update conversation list preview & unread count
      setConversations((prev) => {
        const idx = prev.findIndex((c) => c.id === msg.conversationId);
        if (idx === -1) {
          loadConversations();
          return prev;
        }
        const updated = { ...prev[idx] };
        updated.lastMessage = msg;
        updated.updatedAt = msg.createdAt;
        if (msg.conversationId !== activeId && msg.senderId !== user?.id) {
          updated.unreadCount = (updated.unreadCount || 0) + 1;
        }
        const rest = prev.filter((c) => c.id !== msg.conversationId);
        return [updated, ...rest];
      });

      if (msg.conversationId === activeId) {
        setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
        setTimeout(scrollToBottom, 50);
        if (msg.senderId !== user?.id) {
          socket.emit('conversation:read', { conversationId: activeId });
        }
      }
    };

    const handleReadReceipt = (data: {
      conversationId: string;
      userId: string;
      lastReadAt: string;
    }) => {
      if (data.conversationId === activeId && data.userId !== user?.id) {
        setOtherLastReadAt(data.lastReadAt);
      }
    };

    const handleTypingStart = (data: { conversationId: string; userId: string }) => {
      if (data.conversationId === activeId && data.userId !== user?.id) {
        setTypingUserId(data.userId);
      }
    };

    const handleTypingStop = (data: { conversationId: string; userId: string }) => {
      if (data.conversationId === activeId && data.userId !== user?.id) {
        setTypingUserId(null);
      }
    };

    socket.on('message:new', handleNewMessage);
    socket.on('conversation:read', handleReadReceipt);
    socket.on('typing:start', handleTypingStart);
    socket.on('typing:stop', handleTypingStop);

    return () => {
      socket.off('message:new', handleNewMessage);
      socket.off('conversation:read', handleReadReceipt);
      socket.off('typing:start', handleTypingStart);
      socket.off('typing:stop', handleTypingStop);
    };
  }, [socket, activeId, user?.id, loadConversations]);

  const handleComposerChange = (val: string) => {
    setComposerText(val);
    if (!socket || !activeId) return;

    socket.emit('typing:start', { conversationId: activeId });
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit('typing:stop', { conversationId: activeId });
    }, 1500);
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const content = composerText.trim();
    if (!content || !activeId || isSending) return;

    setIsSending(true);
    setError('');
    setComposerText('');

    if (socket && isConnected) {
      socket.emit('typing:stop', { conversationId: activeId });
      socket.emit(
        'message:send',
        { conversationId: activeId, content },
        (ack: { ok: boolean; message?: Message; error?: string }) => {
          setIsSending(false);
          if (!ack?.ok) {
            setError(ack?.error || 'Failed to send message');
            setComposerText(content);
          } else if (ack.message) {
            setMessages((prev) =>
              prev.some((m) => m.id === ack.message!.id) ? prev : [...prev, ack.message!],
            );
            setTimeout(scrollToBottom, 50);
          }
        },
      );
    } else {
      // Fallback to REST if socket is temporarily disconnected
      try {
        const msg = await api.post<Message>(`/conversations/${activeId}/messages`, { content });
        setMessages((prev) => [...prev, msg]);
        setTimeout(scrollToBottom, 50);
      } catch (err: any) {
        setError(err.message || 'Failed to send message');
        setComposerText(content);
      } finally {
        setIsSending(false);
      }
    }
  };

  const activeConv = conversations.find((c) => c.id === activeId) || null;
  const activePartner = activeConv?.otherUser;
  const activePartnerName = activePartner?.profile
    ? `${activePartner.profile.firstName} ${activePartner.profile.lastName}`.trim()
    : 'Student';
  const isPartnerOnline = activePartner ? onlineUsers.has(activePartner.id) : false;

  const filteredConversations = conversations.filter((c) => {
    if (!searchTerm.trim()) return true;
    const name = c.otherUser?.profile
      ? `${c.otherUser.profile.firstName} ${c.otherUser.profile.lastName}`.toLowerCase()
      : '';
    return name.includes(searchTerm.trim().toLowerCase());
  });

  if (isLoadingConvs) {
    return <LoadingState message="Loading conversations..." />;
  }

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-surface-900 dark:text-white">Messages</h1>
          <p className="mt-0.5 text-xs text-surface-500 dark:text-surface-400">
            Real-time chat with your skill exchange partners.
          </p>
        </div>
        <Badge variant={isConnected ? 'success' : 'secondary'} className="gap-1">
          {isConnected ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
          {isConnected ? 'Live' : 'Reconnecting'}
        </Badge>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      <Card className="overflow-hidden">
        <div className="grid h-[calc(100dvh-185px)] min-h-[400px] sm:h-[calc(100dvh-210px)] md:min-h-[480px] md:grid-cols-12">
          {/* Conversation Sidebar */}
          <div
            className={cn(
              'flex flex-col border-r border-surface-100 dark:border-surface-800 md:col-span-4',
              activeId ? 'hidden md:flex' : 'flex',
            )}
          >
            <div className="border-b border-surface-100 p-3 dark:border-surface-800">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-surface-400" />
                <input
                  type="text"
                  placeholder="Search conversations..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="h-8 w-full rounded-xl border border-surface-200 bg-surface-50 pl-8 pr-3 text-xs text-surface-900 placeholder:text-surface-400 focus:border-primary-500 focus:bg-white focus:outline-none dark:border-surface-700 dark:bg-surface-800 dark:text-surface-100"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {filteredConversations.length === 0 ? (
                <EmptyState
                  icon={MessageSquare}
                  title="No conversations"
                  description="Send or accept a skill exchange request to start chatting with a partner."
                  action={
                    <Link to="/app/requests">
                      <Button size="sm" variant="outline">View Exchanges</Button>
                    </Link>
                  }
                  className="py-10"
                />
              ) : (
                filteredConversations.map((conv) => {
                  const p = conv.otherUser?.profile;
                  const name = p ? `${p.firstName} ${p.lastName}`.trim() : 'Student';
                  const online = conv.otherUser ? onlineUsers.has(conv.otherUser.id) : false;
                  const active = conv.id === activeId;

                  return (
                    <button
                      key={conv.id}
                      onClick={() => setActiveId(conv.id)}
                      className={cn(
                        'flex w-full items-center gap-3 rounded-xl p-2.5 text-left transition-colors',
                        active
                          ? 'bg-primary-50 dark:bg-primary-950/40'
                          : 'hover:bg-surface-50 dark:hover:bg-surface-800/60',
                      )}
                    >
                      <div className="relative shrink-0">
                        <Avatar src={p?.avatar} alt={name} size="md" />
                        {online && (
                          <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500 dark:border-surface-900" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-xs font-semibold text-surface-900 dark:text-white">
                            {name}
                          </p>
                          {conv.lastMessage && (
                            <span className="shrink-0 text-[10px] text-surface-400">
                              {new Date(conv.lastMessage.createdAt).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 flex items-center justify-between gap-2">
                          <p className="truncate text-[11px] text-surface-500 dark:text-surface-400">
                            {conv.lastMessage?.content || 'No messages yet'}
                          </p>
                          {conv.unreadCount > 0 && (
                            <span className="flex h-4 min-w-4 shrink-0 items-center justify-center rounded-full bg-primary-600 px-1 text-[10px] font-bold text-white">
                              {conv.unreadCount}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Message Window */}
          <div
            className={cn(
              'flex flex-col md:col-span-8',
              !activeId ? 'hidden md:flex' : 'flex',
            )}
          >
            {!activeConv ? (
              <div className="flex flex-1 items-center justify-center p-6">
                <EmptyState
                  icon={MessageSquare}
                  title="Select a conversation"
                  description="Choose an exchange partner from the sidebar to view your message history."
                />
              </div>
            ) : (
              <>
                {/* Chat Header */}
                <div className="flex items-center justify-between gap-2 border-b border-surface-100 px-3 py-3 sm:px-4 dark:border-surface-800">
                  <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                    <button
                      onClick={() => setActiveId(null)}
                      className="rounded-lg p-1.5 text-surface-500 hover:bg-surface-100 md:hidden"
                      aria-label="Back to conversations"
                    >
                      <ArrowLeft className="h-4 w-4" />
                    </button>
                    <div className="relative shrink-0">
                      <Avatar src={activePartner?.profile?.avatar} alt={activePartnerName} size="sm" />
                      {isPartnerOnline && (
                        <span className="absolute bottom-0 right-0 h-2 w-2 rounded-full border border-white bg-emerald-500" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <Link
                        to={`/app/matches/${activePartner?.id}`}
                        className="block truncate text-sm font-semibold text-surface-900 hover:text-primary-600 dark:text-white"
                      >
                        {activePartnerName}
                      </Link>
                      <p className="truncate text-[11px] text-surface-500 dark:text-surface-400">
                        {typingUserId
                          ? 'Typing...'
                          : isPartnerOnline
                          ? 'Online'
                          : activePartner?.profile?.university || 'Offline'}
                      </p>
                    </div>
                  </div>

                  {activePartner && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="shrink-0 text-xs text-surface-400 hover:text-red-600"
                      onClick={() => setReportOpen(true)}
                    >
                      <Flag className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Report</span>
                    </Button>
                  )}
                </div>

                {/* Messages Feed */}
                <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-surface-50/40 dark:bg-surface-950/40">
                  {isLoadingMsgs ? (
                    <LoadingState message="Loading messages..." />
                  ) : messages.length === 0 ? (
                    <div className="flex h-full items-center justify-center">
                      <p className="text-xs text-surface-400">
                        No messages yet. Say hello to start coordinating your skill exchange!
                      </p>
                    </div>
                  ) : (
                    messages.map((msg) => {
                      const isOwn = msg.senderId === user?.id;
                      const isRead =
                        isOwn &&
                        otherLastReadAt &&
                        new Date(otherLastReadAt).getTime() >= new Date(msg.createdAt).getTime();

                      return (
                        <div
                          key={msg.id}
                          className={cn('flex', isOwn ? 'justify-end' : 'justify-start')}
                        >
                          <div
                            className={cn(
                              'max-w-[78%] rounded-2xl px-3.5 py-2 text-sm shadow-soft',
                              isOwn
                                ? 'bg-primary-600 text-white rounded-br-sm'
                                : 'bg-white text-surface-900 border border-surface-200/70 rounded-bl-sm dark:bg-surface-900 dark:text-surface-100 dark:border-surface-800',
                            )}
                          >
                            <p className="whitespace-pre-wrap break-words leading-relaxed">
                              {renderMessageContent(msg.content, isOwn)}
                            </p>
                            <div
                              className={cn(
                                'mt-1 flex items-center justify-end gap-1 text-[10px]',
                                isOwn ? 'text-primary-100' : 'text-surface-400',
                              )}
                            >
                              <span>
                                {new Date(msg.createdAt).toLocaleTimeString([], {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </span>
                              {isOwn && (
                                isRead ? (
                                  <CheckCheck className="h-3 w-3 text-emerald-300" />
                                ) : (
                                  <Check className="h-3 w-3 opacity-80" />
                                )
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Composer */}
                <form
                  onSubmit={handleSend}
                  className="flex items-center gap-2 border-t border-surface-100 bg-white p-3 dark:border-surface-800 dark:bg-surface-900"
                >
                  <input
                    type="text"
                    placeholder="Type a message or paste a link..."
                    value={composerText}
                    onChange={(e) => handleComposerChange(e.target.value)}
                    maxLength={2000}
                    className="h-10 flex-1 rounded-xl border border-surface-200 bg-surface-50 px-3.5 text-sm text-surface-900 placeholder:text-surface-400 focus:border-primary-500 focus:bg-white focus:outline-none dark:border-surface-700 dark:bg-surface-800 dark:text-surface-100"
                  />
                  <Button type="submit" disabled={!composerText.trim() || isSending} className="rounded-xl">
                    <Send className="h-4 w-4" />
                    <span className="hidden sm:inline">Send</span>
                  </Button>
                </form>
              </>
            )}
          </div>
        </div>
      </Card>

      {activePartner && (
        <ReportUserDialog
          open={reportOpen}
          onOpenChange={setReportOpen}
          targetUserId={activePartner.id}
          targetName={activePartnerName}
          contextType="CHAT"
          conversationId={activeConv?.id}
        />
      )}
    </div>
  );
}
