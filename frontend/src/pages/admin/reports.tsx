import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Flag, Search, Eye, CheckCircle2, X, AlertCircle } from 'lucide-react';
import {
  Badge, Button, EmptyState, Input, Pagination, Skeleton, Textarea,
} from '@/components/ui';
import { AdminConfirmDialog, AdminToast, type ToastMessage } from '@/components/admin/admin-toast';
import { api } from '@/lib/api';
import { REPORT_REASONS } from '@/lib/constants';
import { cn } from '@/lib/utils';
import type { PaginatedResponse, Report } from '@/types';

const cardClass =
  'rounded-[20px] border border-surface-200/80 bg-white shadow-soft dark:border-[#1D3530] dark:bg-[#172521]';

export default function AdminReportsPage() {
  const [searchParams] = useSearchParams();
  const [filter, setFilter] = useState<'all' | 'pending' | 'resolved'>('all');
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [page, setPage] = useState(1);

  const [results, setResults] = useState<PaginatedResponse<Report> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const [drawerReport, setDrawerReport] = useState<Report | null>(null);
  const [resolveTarget, setResolveTarget] = useState<{
    report: Report;
    status: 'RESOLVED' | 'DISMISSED';
  } | null>(null);
  const [resolutionNote, setResolutionNote] = useState('');
  const [isBusy, setIsBusy] = useState(false);

  const loadReports = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const params: Record<string, string> = {
        filter,
        page: String(page),
        limit: '12',
      };
      if (search.trim()) params.search = search.trim();
      const res = await api.get<PaginatedResponse<Report>>('/admin/reports', params);
      setResults(res);
    } catch (err: any) {
      setError(err.message || 'Failed to load reports');
    } finally {
      setIsLoading(false);
    }
  }, [filter, page, search]);

  useEffect(() => {
    const t = setTimeout(loadReports, 250);
    return () => clearTimeout(t);
  }, [loadReports]);

  const confirmResolve = async () => {
    if (!resolveTarget) return;
    setIsBusy(true);
    try {
      const updated = await api.patch<Report>(
        `/admin/reports/${resolveTarget.report.id}/resolve`,
        {
          status: resolveTarget.status,
          resolution: resolutionNote.trim() || undefined,
        },
      );
      setToast({
        type: 'success',
        text: `Report ${resolveTarget.status === 'RESOLVED' ? 'resolved' : 'dismissed'}.`,
      });
      if (drawerReport?.id === updated.id) setDrawerReport(updated);
      setResolveTarget(null);
      setResolutionNote('');
      await loadReports();
    } catch (err: any) {
      setToast({ type: 'error', text: err.message || 'Failed to update report' });
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <div>
        <h1 className="text-xl font-bold">Moderation & Reports</h1>
        <p className="mt-0.5 text-xs text-[#6B7280] dark:text-surface-400">
          Review reports filed from student profiles, chat conversations, and reviews.
        </p>
      </div>

      {/* Filter Bar */}
      <div className={`${cardClass} flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between`}>
        <div className="flex flex-wrap gap-1.5">
          {(['all', 'pending', 'resolved'] as const).map((f) => (
            <button
              key={f}
              onClick={() => {
                setFilter(f);
                setPage(1);
              }}
              className={cn(
                'rounded-xl px-3.5 py-1.5 text-xs font-semibold capitalize transition-colors',
                filter === f
                  ? 'bg-[#0E7C66] text-white'
                  : 'bg-[#F4F8F7] text-[#6B7280] hover:text-[#111827] dark:bg-[#0F1B18] dark:text-surface-400',
              )}
            >
              {f}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#6B7280]" />
          <Input
            placeholder="Search description or email..."
            className="pl-9"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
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
            <Skeleton key={i} className="h-14 w-full rounded-xl" />
          ))}
        </div>
      ) : !results || results.data.length === 0 ? (
        <div className={`${cardClass} p-6`}>
          <EmptyState
            icon={Flag}
            title="No reports found"
            description="No reports match the selected filter."
          />
        </div>
      ) : (
        <div className={`${cardClass} overflow-hidden`}>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-surface-100 bg-[#F4F8F7] text-[#6B7280] dark:border-[#1D3530] dark:bg-[#0F1B18] dark:text-surface-400">
                <tr>
                  <th className="px-4 py-3 font-semibold">Context</th>
                  <th className="px-4 py-3 font-semibold">Reason</th>
                  <th className="px-4 py-3 font-semibold">Target</th>
                  <th className="px-4 py-3 font-semibold">Filed By</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Created</th>
                  <th className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-100 dark:divide-[#1D3530]">
                {results.data.map((r) => {
                  const isPending = r.status === 'OPEN' || r.status === 'UNDER_REVIEW';
                  return (
                    <tr key={r.id} className="hover:bg-[#F4F8F7]/60 dark:hover:bg-[#0F1B18]/40">
                      <td className="px-4 py-3">
                        <Badge variant="outline">{r.contextType}</Badge>
                      </td>
                      <td className="px-4 py-3 font-medium">
                        {REPORT_REASONS[r.reason] || r.reason}
                      </td>
                      <td className="px-4 py-3">{r.target?.email}</td>
                      <td className="px-4 py-3 text-[#6B7280]">{r.filer?.email}</td>
                      <td className="px-4 py-3">
                        <Badge
                          variant={
                            r.status === 'RESOLVED'
                              ? 'success'
                              : r.status === 'DISMISSED'
                              ? 'secondary'
                              : 'warning'
                          }
                        >
                          {r.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-[#6B7280]">
                        {new Date(r.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button size="sm" variant="ghost" onClick={() => setDrawerReport(r)}>
                            <Eye className="h-3.5 w-3.5" />
                            Details
                          </Button>
                          {isPending && (
                            <Button
                              size="sm"
                              className="bg-[#0E7C66] hover:bg-[#0B6552]"
                              onClick={() => setResolveTarget({ report: r, status: 'RESOLVED' })}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Resolve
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

      {/* Detail Drawer */}
      {drawerReport && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/30 backdrop-blur-sm"
            onClick={() => setDrawerReport(null)}
          />
          <aside className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col justify-between border-l border-surface-200 bg-white p-6 shadow-modal dark:border-[#1D3530] dark:bg-[#172521]">
            <div className="space-y-4 overflow-y-auto">
              <div className="flex items-center justify-between border-b border-surface-100 pb-3 dark:border-[#1D3530]">
                <div>
                  <h2 className="text-base font-bold">Report Details</h2>
                  <p className="text-[11px] text-[#6B7280]">ID: {drawerReport.id}</p>
                </div>
                <button
                  onClick={() => setDrawerReport(null)}
                  className="rounded-lg p-1.5 hover:bg-surface-100 dark:hover:bg-[#1D3530]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <div className="flex gap-2">
                  <Badge variant="outline">{drawerReport.contextType}</Badge>
                  <Badge variant="warning">{drawerReport.status}</Badge>
                </div>
                <div>
                  <p className="text-[#6B7280]">Reason</p>
                  <p className="font-semibold">
                    {REPORT_REASONS[drawerReport.reason] || drawerReport.reason}
                  </p>
                </div>
                <div>
                  <p className="text-[#6B7280]">Target User</p>
                  <p className="font-semibold">{drawerReport.target?.email}</p>
                </div>
                <div>
                  <p className="text-[#6B7280]">Filed By</p>
                  <p className="font-semibold">{drawerReport.filer?.email}</p>
                </div>
                <div>
                  <p className="text-[#6B7280]">Description</p>
                  <p className="mt-1 rounded-xl bg-[#F4F8F7] p-3 leading-relaxed dark:bg-[#0F1B18]">
                    {drawerReport.description}
                  </p>
                </div>
                {drawerReport.review && (
                  <div>
                    <p className="text-[#6B7280]">Reported Review Content</p>
                    <div className="mt-1 rounded-xl border border-surface-200 p-3 dark:border-[#1D3530]">
                      <p className="font-semibold">Rating: {drawerReport.review.rating} / 5</p>
                      <p className="mt-1">{drawerReport.review.comment || 'No comment'}</p>
                    </div>
                  </div>
                )}
                {drawerReport.resolution && (
                  <div>
                    <p className="text-[#6B7280]">Admin Resolution Note</p>
                    <p className="mt-1 rounded-xl bg-[#E4F3EF] p-3 text-[#0E7C66] dark:bg-[#1D3530] dark:text-[#E4F3EF]">
                      {drawerReport.resolution}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {(drawerReport.status === 'OPEN' || drawerReport.status === 'UNDER_REVIEW') && (
              <div className="mt-4 flex gap-2 border-t border-surface-100 pt-4 dark:border-[#1D3530]">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => setResolveTarget({ report: drawerReport, status: 'DISMISSED' })}
                >
                  Dismiss
                </Button>
                <Button
                  className="flex-1 bg-[#0E7C66] hover:bg-[#0B6552]"
                  onClick={() => setResolveTarget({ report: drawerReport, status: 'RESOLVED' })}
                >
                  Resolve Report
                </Button>
              </div>
            )}
          </aside>
        </>
      )}

      <AdminConfirmDialog
        open={!!resolveTarget}
        onOpenChange={(o) => !o && setResolveTarget(null)}
        title={resolveTarget?.status === 'RESOLVED' ? 'Resolve Report' : 'Dismiss Report'}
        description={`Confirm marking this report as ${resolveTarget?.status.toLowerCase()}?`}
        confirmLabel={resolveTarget?.status === 'RESOLVED' ? 'Resolve' : 'Dismiss'}
        isBusy={isBusy}
        onConfirm={confirmResolve}
      >
        <div className="mt-2">
          <Textarea
            label="Admin Resolution Note (optional)"
            placeholder="Add context or moderation decision..."
            value={resolutionNote}
            onChange={(e) => setResolutionNote(e.target.value)}
            maxLength={1000}
          />
        </div>
      </AdminConfirmDialog>

      <AdminToast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}

