import { useEffect, useState, useCallback } from 'react';
import {
  ResponsiveContainer, AreaChart, Area, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip,
} from 'recharts';
import { BarChart3, Users, AlertCircle } from 'lucide-react';
import { EmptyState, Skeleton } from '@/components/ui';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';
import type { AdminOverviewResponse } from '@/types';

interface AdminAnalyticsResponse extends AdminOverviewResponse {
  dailyActivity: {
    date: string;
    label: string;
    exchanges: number;
    sessionsCompleted: number;
    sessionsScheduled: number;
  }[];
  reportsByStatus: { status: string; count: number }[];
}

const cardClass =
  'rounded-[20px] border border-surface-200/80 bg-white p-5 shadow-soft dark:border-[#1D3530] dark:bg-[#172521]';

export default function AdminAnalyticsPage() {
  const [range, setRange] = useState<'7d' | '30d' | '90d'>('30d');
  const [data, setData] = useState<AdminAnalyticsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAnalytics = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const res = await api.get<AdminAnalyticsResponse>('/admin/analytics', { range });
      setData(res);
    } catch (err: any) {
      setError(err.message || 'Failed to load analytics');
    } finally {
      setIsLoading(false);
    }
  }, [range]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl space-y-5">
        <Skeleton className="h-10 w-64 rounded-xl" />
        <div className="grid gap-5 lg:grid-cols-2">
          <Skeleton className="h-72 rounded-[20px]" />
          <Skeleton className="h-72 rounded-[20px]" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className={`${cardClass} flex items-center gap-2 text-xs text-red-700`}>
        <AlertCircle className="h-4 w-4 shrink-0" />
        {error || 'Unable to load analytics'}
      </div>
    );
  }

  const hasDaily = data.dailyActivity.some(
    (d) => d.exchanges > 0 || d.sessionsCompleted > 0 || d.sessionsScheduled > 0,
  );
  const hasReports = data.reportsByStatus.length > 0;

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold">Platform Analytics</h1>
          <p className="mt-0.5 text-xs text-[#6B7280] dark:text-surface-400">
            Real PostgreSQL aggregations across users, exchanges, sessions, and moderation.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-surface-200 bg-white p-0.5 dark:border-[#1D3530] dark:bg-[#172521]">
          {(['7d', '30d', '90d'] as const).map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={cn(
                'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
                range === r
                  ? 'bg-[#0E7C66] text-white'
                  : 'text-[#6B7280] hover:text-[#111827] dark:text-surface-400',
              )}
            >
              {r === '7d' ? '7 days' : r === '30d' ? '30 days' : '90 days'}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className={cardClass}>
          <h3 className="text-sm font-semibold">Exchanges & Sessions Over Time ({range})</h3>
          <div className="mt-4 h-64">
            {!hasDaily ? (
              <EmptyState icon={BarChart3} title="No activity in selected range" description="Exchanges and sessions will chart here." className="py-10" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.dailyActivity} margin={{ top: 5, right: 5, left: -24, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} minTickGap={20} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
                  <Tooltip />
                  <Area type="monotone" dataKey="exchanges" name="Exchanges" stroke="#0E7C66" fill="#E4F3EF" strokeWidth={2} />
                  <Area type="monotone" dataKey="sessionsCompleted" name="Completed Sessions" stroke="#3B82F6" fill="none" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className={cardClass}>
          <h3 className="text-sm font-semibold">Reports Breakdown by Status</h3>
          <div className="mt-4 h-64">
            {!hasReports ? (
              <EmptyState icon={Users} title="No reports filed" description="Moderation status counts will appear here." className="py-10" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.reportsByStatus} margin={{ top: 5, right: 5, left: -24, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="status" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
                  <Tooltip />
                  <Bar dataKey="count" name="Reports" fill="#0E7C66" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

