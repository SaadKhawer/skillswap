import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Search, Users, Eye, Ban, CheckCircle2, AlertCircle,
} from 'lucide-react';
import {
  Avatar, Badge, Button, Dialog, DialogContent, DialogHeader, DialogTitle,
  EmptyState, Input, Pagination, Select, Skeleton, Textarea,
} from '@/components/ui';
import { AdminConfirmDialog, AdminToast, type ToastMessage } from '@/components/admin/admin-toast';
import { api } from '@/lib/api';
import type { PaginatedResponse, User } from '@/types';

const cardClass =
  'rounded-[20px] border border-surface-200/80 bg-white shadow-soft dark:border-[#1D3530] dark:bg-[#172521]';

export default function AdminStudentsPage() {
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [status, setStatus] = useState('');
  const [role, setRole] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [page, setPage] = useState(1);

  const [results, setResults] = useState<PaginatedResponse<User> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const [detailUser, setDetailUser] = useState<User | null>(null);
  const [blockTarget, setBlockTarget] = useState<{ user: User; action: 'block' | 'unblock' } | null>(null);
  const [actionReason, setActionReason] = useState('');
  const [isBusy, setIsBusy] = useState(false);

  const loadStudents = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const params: Record<string, string> = {
        page: String(page),
        limit: '12',
        sortBy,
      };
      if (search.trim()) params.search = search.trim();
      if (status) params.status = status;
      if (role) params.role = role;

      const res = await api.get<PaginatedResponse<User>>('/admin/students', params);
      setResults(res);
    } catch (err: any) {
      setError(err.message || 'Failed to load students');
    } finally {
      setIsLoading(false);
    }
  }, [page, search, status, role, sortBy]);

  useEffect(() => {
    const t = setTimeout(loadStudents, 250);
    return () => clearTimeout(t);
  }, [loadStudents]);

  const openDetails = async (id: string) => {
    try {
      const full = await api.get<User>(`/admin/students/${id}`);
      setDetailUser(full);
    } catch (err: any) {
      setToast({ type: 'error', text: err.message || 'Failed to load user details' });
    }
  };

  const confirmBlockToggle = async () => {
    if (!blockTarget) return;
    setIsBusy(true);
    try {
      await api.patch(`/admin/students/${blockTarget.user.id}/${blockTarget.action}`, {
        reason: actionReason.trim() || undefined,
      });
      setToast({
        type: 'success',
        text:
          blockTarget.action === 'block'
            ? `User ${blockTarget.user.email} has been blocked.`
            : `User ${blockTarget.user.email} has been unblocked.`,
      });
      setBlockTarget(null);
      setActionReason('');
      await loadStudents();
    } catch (err: any) {
      setToast({ type: 'error', text: err.message || 'Action failed' });
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <div>
        <h1 className="text-xl font-bold">Students & Users</h1>
        <p className="mt-0.5 text-xs text-[#6B7280] dark:text-surface-400">
          Manage registered student accounts, inspect activity, and enforce suspensions.
        </p>
      </div>

      {/* Filters */}
      <div className={`${cardClass} p-4`}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#6B7280]" />
            <Input
              placeholder="Search name, email, university..."
              className="pl-9"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <Select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="SUSPENDED">Blocked (Suspended)</option>
            <option value="DEACTIVATED">Deactivated</option>
          </Select>

          <Select
            value={role}
            onChange={(e) => {
              setRole(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All roles</option>
            <option value="STUDENT">Student</option>
            <option value="MODERATOR">Moderator</option>
            <option value="ADMIN">Admin</option>
          </Select>

          <Select
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value);
              setPage(1);
            }}
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="name">Name A–Z</option>
          </Select>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {isLoading ? (
        <div className={`${cardClass} p-5 space-y-3`}>
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full rounded-xl" />
          ))}
        </div>
      ) : !results || results.data.length === 0 ? (
        <div className={`${cardClass} p-6`}>
          <EmptyState icon={Users} title="No users found" description="No registered users match your filters." />
        </div>
      ) : (
        <div className={`${cardClass} overflow-hidden`}>
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-surface-100 bg-[#F4F8F7] text-[#6B7280] dark:border-[#1D3530] dark:bg-[#0F1B18] dark:text-surface-400">
                <tr>
                  <th className="px-4 py-3 font-semibold">Student</th>
                  <th className="px-4 py-3 font-semibold">Email</th>
                  <th className="px-4 py-3 font-semibold">Role</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Skills</th>
                  <th className="px-4 py-3 font-semibold">Joined</th>
                  <th className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-100 dark:divide-[#1D3530]">
                {results.data.map((u) => {
                  const name = u.profile
                    ? `${u.profile.firstName} ${u.profile.lastName}`.trim()
                    : '—';
                  return (
                    <tr key={u.id} className="hover:bg-[#F4F8F7]/60 dark:hover:bg-[#0F1B18]/40">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <Avatar src={u.profile?.avatar} alt={name} size="sm" />
                          <div>
                            <p className="font-semibold">{name}</p>
                            {u.profile?.university && (
                              <p className="text-[11px] text-[#6B7280]">{u.profile.university}</p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-[#6B7280] dark:text-surface-300">{u.email}</td>
                      <td className="px-4 py-3">
                        <Badge variant={u.role === 'ADMIN' ? 'default' : 'secondary'}>
                          {u.role}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={u.status === 'ACTIVE' ? 'success' : 'destructive'}>
                          {u.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">{u._count?.userSkills ?? 0}</td>
                      <td className="px-4 py-3 text-[#6B7280]">
                        {new Date(u.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button size="sm" variant="ghost" onClick={() => openDetails(u.id)}>
                            <Eye className="h-3.5 w-3.5" />
                            View
                          </Button>
                          {u.status === 'ACTIVE' ? (
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-red-600 hover:bg-red-50"
                              onClick={() => setBlockTarget({ user: u, action: 'block' })}
                            >
                              <Ban className="h-3.5 w-3.5" />
                              Block
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-[#0E7C66]"
                              onClick={() => setBlockTarget({ user: u, action: 'unblock' })}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Unblock
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="divide-y divide-surface-100 md:hidden dark:divide-[#1D3530]">
            {results.data.map((u) => {
              const name = u.profile ? `${u.profile.firstName} ${u.profile.lastName}`.trim() : u.email;
              return (
                <div key={u.id} className="space-y-3 p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <Avatar src={u.profile?.avatar} alt={name} size="sm" />
                      <div>
                        <p className="text-sm font-semibold">{name}</p>
                        <p className="text-xs text-[#6B7280]">{u.email}</p>
                      </div>
                    </div>
                    <Badge variant={u.status === 'ACTIVE' ? 'success' : 'destructive'}>
                      {u.status}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between text-xs text-[#6B7280]">
                    <span>Role: {u.role} · Skills: {u._count?.userSkills ?? 0}</span>
                    <span>{new Date(u.createdAt).toLocaleDateString()}</span>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" className="flex-1" onClick={() => openDetails(u.id)}>
                      View
                    </Button>
                    {u.status === 'ACTIVE' ? (
                      <Button
                        size="sm"
                        variant="destructive"
                        className="flex-1"
                        onClick={() => setBlockTarget({ user: u, action: 'block' })}
                      >
                        Block
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        className="flex-1 bg-[#0E7C66] hover:bg-[#0B6552]"
                        onClick={() => setBlockTarget({ user: u, action: 'unblock' })}
                      >
                        Unblock
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="p-4">
            <Pagination
              page={results.page}
              totalPages={results.totalPages}
              total={results.total}
              onPageChange={setPage}
            />
          </div>
        </div>
      )}

      {/* User Detail Modal */}
      <Dialog open={!!detailUser} onOpenChange={(o) => !o && setDetailUser(null)}>
        <DialogContent className="max-w-lg rounded-[20px] dark:border-[#1D3530] dark:bg-[#172521]">
          <DialogHeader>
            <DialogTitle>User Details</DialogTitle>
          </DialogHeader>
          {detailUser && (
            <div className="space-y-4 text-xs">
              <div className="flex items-center gap-3">
                <Avatar
                  src={detailUser.profile?.avatar}
                  alt={detailUser.email}
                  size="lg"
                />
                <div>
                  <p className="text-sm font-bold">
                    {detailUser.profile
                      ? `${detailUser.profile.firstName} ${detailUser.profile.lastName}`
                      : detailUser.email}
                  </p>
                  <p className="text-[#6B7280]">{detailUser.email}</p>
                  <div className="mt-1 flex gap-1.5">
                    <Badge variant="default">{detailUser.role}</Badge>
                    <Badge variant={detailUser.status === 'ACTIVE' ? 'success' : 'destructive'}>
                      {detailUser.status}
                    </Badge>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#F4F8F7] p-3 dark:bg-[#0F1B18]">
                <p>University: <span className="font-semibold">{detailUser.profile?.university || '—'}</span></p>
                <p>Department: <span className="font-semibold">{detailUser.profile?.department || '—'}</span></p>
                <p>Skills Offered: <span className="font-semibold">{detailUser.userSkills?.length ?? 0}</span></p>
                <p>Learning Goals: <span className="font-semibold">{detailUser.learningGoals?.length ?? 0}</span></p>
                <p>Reports Received: <span className="font-semibold">{detailUser._count?.reportsReceived ?? 0}</span></p>
                <p>Last Active: <span className="font-semibold">{detailUser.lastActiveAt ? new Date(detailUser.lastActiveAt).toLocaleDateString() : '—'}</span></p>
              </div>

              {detailUser.userSkills && detailUser.userSkills.length > 0 && (
                <div>
                  <p className="mb-1.5 font-semibold">Teaching Skills</p>
                  <div className="flex flex-wrap gap-1.5">
                    {detailUser.userSkills.map((us) => (
                      <Badge key={us.id} variant="secondary">
                        {us.skill?.name} ({us.level})
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Block / Unblock Confirmation */}
      <AdminConfirmDialog
        open={!!blockTarget}
        onOpenChange={(o) => !o && setBlockTarget(null)}
        title={blockTarget?.action === 'block' ? 'Block User Account' : 'Unblock User Account'}
        description={
          blockTarget?.action === 'block'
            ? `Blocking ${blockTarget.user.email} immediately revokes their tokens, hides them from Explore/Matching, and prevents login or messaging.`
            : `Reactivate ${blockTarget?.user.email} and restore full platform access?`
        }
        confirmLabel={blockTarget?.action === 'block' ? 'Block User' : 'Unblock User'}
        destructive={blockTarget?.action === 'block'}
        isBusy={isBusy}
        onConfirm={confirmBlockToggle}
      >
        <div className="mt-2">
          <Textarea
            label="Reason (optional)"
            placeholder="Enter reason for audit log..."
            value={actionReason}
            onChange={(e) => setActionReason(e.target.value)}
          />
        </div>
      </AdminConfirmDialog>

      <AdminToast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}

