import { useEffect, useState, useCallback } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { BarChart3, AlertCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, EmptyState, Skeleton } from '@/components/ui';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';
import type { DashboardAnalytics } from '@/types';

type RangeOption = '7d' | '30d' | '90d';

const RANGES: { value: RangeOption; label: string }[] = [
  { value: '7d', label: '7 days' },
  { value: '30d', label: '30 days' },
  { value: '90d', label: '90 days' },
];

export function LearningActivityChart() {
  const [range, setRange] = useState<RangeOption>('30d');
  const [analytics, setAnalytics] = useState<DashboardAnalytics | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchAnalytics = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const data = await api.get<DashboardAnalytics>('/dashboard/analytics', { range });
      setAnalytics(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load learning activity');
    } finally {
      setIsLoading(false);
    }
  }, [range]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  const hasActivity =
    analytics &&
    (analytics.totals.sessionsCompleted > 0 ||
      analytics.totals.sessionsScheduled > 0 ||
      analytics.totals.exchangesCreated > 0);

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 pb-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-primary-600" />
            Learning Activity
          </CardTitle>
          <p className="mt-0.5 text-xs text-surface-500">
            Completed sessions, scheduled sessions, and exchange requests over time.
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-surface-200 bg-surface-50 p-0.5">
          {RANGES.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setRange(opt.value)}
              className={cn(
                'rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
                range === opt.value
                  ? 'bg-white text-primary-700 shadow-soft'
                  : 'text-surface-600 hover:text-surface-900',
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </CardHeader>

      <CardContent className="pt-2">
        {error ? (
          <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        ) : isLoading ? (
          <div className="space-y-3 py-4">
            <Skeleton className="h-48 w-full" />
          </div>
        ) : !hasActivity ? (
          <EmptyState
            icon={BarChart3}
            title="No learning activity in this period"
            description="Complete sessions or send exchange requests to see your activity trends here."
            className="py-10"
          />
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-4 text-xs text-surface-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-primary-600" />
                Completed Sessions ({analytics.totals.sessionsCompleted})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-lavender-500" />
                Exchanges Created ({analytics.totals.exchangesCreated})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                Scheduled Sessions ({analytics.totals.sessionsScheduled})
              </span>
            </div>

            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={analytics.series}
                  margin={{ top: 8, right: 8, left: -24, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="completedGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="exchangeGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#a855f7" stopOpacity={0.18} />
                      <stop offset="95%" stopColor="#a855f7" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    tickLine={false}
                    axisLine={false}
                    minTickGap={24}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #e2e8f0',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="sessionsCompleted"
                    name="Completed Sessions"
                    stroke="#4f46e5"
                    strokeWidth={2}
                    fill="url(#completedGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="exchangesCreated"
                    name="Exchanges Created"
                    stroke="#a855f7"
                    strokeWidth={2}
                    fill="url(#exchangeGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="sessionsScheduled"
                    name="Scheduled Sessions"
                    stroke="#10b981"
                    strokeWidth={1.75}
                    fill="none"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

