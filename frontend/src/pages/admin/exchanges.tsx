import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowLeftRight, Search, AlertCircle } from 'lucide-react';
import {
  Badge, EmptyState, Input, Pagination, Select, Skeleton,
} from '@/components/ui';
import { api } from '@/lib/api';
import { EXCHANGE_REQUEST_STATUS } from '@/lib/constants';
import type { ExchangeRequest, ExchangeRequestStatus, PaginatedResponse } from '@/types';

const cardClass =
  'rounded-[20px] border border-surface-200/80 bg-white shadow-soft dark:border-[#1D3530] dark:bg-[#172521]';

export default function AdminExchangesPage() {
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [results, setResults] = useState<PaginatedResponse<ExchangeRequest> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const loadExchanges = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const params: Record<string, string> = { page: String(page), limit: '12' };
      if (search.trim()) params.search = search.trim();
      if (status) params.status = status;
      const res = await api.get<PaginatedResponse<ExchangeRequest>>('/admin/exchanges', params);
      setResults(res);
    } catch (err: any) {
      setError(err.message || 'Failed to load exchanges');
    } finally {
      setIsLoading(false);
    }
  }, [page, search, status]);

  useEffect(() => {
    const t = setTimeout(loadExchanges, 250);
    return () => clearTimeout(t);
  }, [loadExchanges]);

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <div>
        <h1 className="text-xl font-bold">Platform Exchanges</h1>
        <p className="mt-0.5 text-xs text-[#6B7280] dark:text-surface-400">
          Monitor all skill exchange requests and completed swaps across students.
        </p>
      </div>

      <div className={`${cardClass} p-4`}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#6B7280]" />
            <Input
              placeholder="Search skills or participants..."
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
            <option value="PENDING">Pending</option>
            <option value="ACCEPTED">Accepted</option>
            <option value="COMPLETED">Completed</option>
            <option value="REJECTED">Rejected</option>
            <option value="CANCELLED">Cancelled</option>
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
          <EmptyState icon={ArrowLeftRight} title="No exchanges found" description="Skill exchange requests will appear here once students start swapping." />
        </div>
      ) : (
        <div className={`${cardClass} overflow-hidden`}>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-surface-100 bg-[#F4F8F7] text-[#6B7280] dark:border-[#1D3530] dark:bg-[#0F1B18] dark:text-surface-400">
                <tr>
                  <th className="px-4 py-3 font-semibold">Sender</th>
                  <th className="px-4 py-3 font-semibold">Receiver</th>
                  <th className="px-4 py-3 font-semibold">Skill Swap</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Sessions</th>
                  <th className="px-4 py-3 font-semibold">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-100 dark:divide-[#1D3530]">
                {results.data.map((ex) => {
                  const senderName = ex.sender?.profile
                    ? `${ex.sender.profile.firstName} ${ex.sender.profile.lastName}`.trim()
                    : ex.sender?.email;
                  const receiverName = ex.receiver?.profile
                    ? `${ex.receiver.profile.firstName} ${ex.receiver.profile.lastName}`.trim()
                    : ex.receiver?.email;
                  const meta = EXCHANGE_REQUEST_STATUS[ex.status as ExchangeRequestStatus] || {
                    label: ex.status,
                    color: 'secondary',
                  };

                  return (
                    <tr key={ex.id} className="hover:bg-[#F4F8F7]/60 dark:hover:bg-[#0F1B18]/40">
                      <td className="px-4 py-3 font-medium">{senderName}</td>
                      <td className="px-4 py-3 font-medium">{receiverName}</td>
                      <td className="px-4 py-3">
                        <span className="font-semibold text-[#0E7C66]">{ex.offeredSkill?.name}</span>
                        {' ↔ '}
                        <span>{ex.requestedSkill?.name}</span>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={meta.color as any}>{meta.label}</Badge>
                      </td>
                      <td className="px-4 py-3">{ex._count?.sessions ?? 0}</td>
                      <td className="px-4 py-3 text-[#6B7280]">
                        {new Date(ex.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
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
    </div>
  );
}

