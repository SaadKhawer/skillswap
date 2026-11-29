import { useEffect, useState, useCallback } from 'react';
import { Activity, Search, AlertCircle } from 'lucide-react';
import {
  Badge, EmptyState, Input, Pagination, Select, Skeleton,
} from '@/components/ui';
import { api } from '@/lib/api';
import type { AdminAuditLog, PaginatedResponse } from '@/types';

const cardClass =
  'rounded-[20px] border border-surface-200/80 bg-white shadow-soft dark:border-[#1D3530] dark:bg-[#172521]';

export default function AdminActivityPage() {
  const [search, setSearch] = useState('');
  const [action, setAction] = useState('');
  const [page, setPage] = useState(1);
  const [results, setResults] = useState<PaginatedResponse<AdminAuditLog> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const loadActivity = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const params: Record<string, string> = { page: String(page), limit: '20' };
      if (search.trim()) params.search = search.trim();
      if (action) params.action = action;
      const res = await api.get<PaginatedResponse<AdminAuditLog>>('/admin/activity', params);
      setResults(res);
    } catch (err: any) {
      setError(err.message || 'Failed to load activity log');
    } finally {
      setIsLoading(false);
    }
  }, [page, search, action]);

  useEffect(() => {
    const t = setTimeout(loadActivity, 250);
    return () => clearTimeout(t);
  }, [loadActivity]);

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <div>
        <h1 className="text-xl font-bold">Admin Audit & Activity Log</h1>
        <p className="mt-0.5 text-xs text-[#6B7280] dark:text-surface-400">
          Chronological record of administrative moderation and category actions.
        </p>
      </div>

      <div className={`${cardClass} grid gap-3 p-4 sm:grid-cols-2`}>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#6B7280]" />
          <Input
            placeholder="Search audit logs..."
            className="pl-9"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <Select
          value={action}
          onChange={(e) => {
            setAction(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All actions</option>
          <option value="BLOCK_USER">Block User</option>
          <option value="UNBLOCK_USER">Unblock User</option>
          <option value="RESOLVE_REPORT">Resolve Report</option>
          <option value="DISMISS_REPORT">Dismiss Report</option>
          <option value="CREATE_CATEGORY">Create Category</option>
          <option value="UPDATE_CATEGORY">Update Category</option>
          <option value="DELETE_CATEGORY">Delete Category</option>
        </Select>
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
            <Skeleton key={i} className="h-14 w-full rounded-xl" />
          ))}
        </div>
      ) : !results || results.data.length === 0 ? (
        <div className={`${cardClass} p-6`}>
          <EmptyState icon={Activity} title="No audit logs yet" description="Admin actions will be recorded here automatically." />
        </div>
      ) : (
        <div className={`${cardClass} p-5 space-y-3`}>
          {results.data.map((log) => {
            const adminName = log.admin?.profile
              ? `${log.admin.profile.firstName} ${log.admin.profile.lastName}`.trim()
              : log.admin?.email || 'Admin';
            return (
              <div
                key={log.id}
                className="flex flex-col gap-2 rounded-xl border border-surface-100 p-3.5 sm:flex-row sm:items-center sm:justify-between dark:border-[#1D3530]"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="default" className="bg-[#E4F3EF] text-[#0E7C66] dark:bg-[#1D3530] dark:text-[#E4F3EF]">
                      {log.action.replace(/_/g, ' ')}
                    </Badge>
                    <span className="text-xs font-semibold">{adminName}</span>
                    <span className="text-[11px] text-[#6B7280]">({log.entityType})</span>
                  </div>
                  {log.details && (
                    <p className="text-xs text-[#6B7280] dark:text-surface-400">{log.details}</p>
                  )}
                </div>
                <span className="shrink-0 text-[11px] text-[#6B7280]">
                  {new Date(log.createdAt).toLocaleString()}
                </span>
              </div>
            );
          })}

          <Pagination
            page={results.page}
            totalPages={results.totalPages}
            total={results.total}
            onPageChange={setPage}
          />
        </div>
      )}
    </div>
  );
}

