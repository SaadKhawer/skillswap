import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer, AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip,
} from 'recharts';
import {
  Users, UserCheck, BookOpen, ArrowLeftRight, CheckCircle2, Flag,
  Activity, FolderKanban, AlertCircle, RefreshCw, BarChart3,
} from 'lucide-react';
import {
  Badge, Button, EmptyState, Skeleton, Textarea,
} from '@/components/ui';
import { AdminConfirmDialog, AdminToast, type ToastMessage } from '@/components/admin/admin-toast';
import { api } from '@/lib/api';
import { useAuth } from '@/hooks/use-auth';
import { cn } from '@/lib/utils';
import type { AdminOverviewResponse, Report } from '@/types';

const STATUS_COLORS: Record<string, string> = {
  PENDING: '#F59E0B',
  ACCEPTED: '#0E7C66',
  COMPLETED: '#3B82F6',
  REJECTED: '#EF4444',
  DECLINED: '#EF4444',
  CANCELLED: '#94A3B8',
  EXPIRED: '#CBD5E1',
};

const cardClass =
  'rounded-[20px] border border-surface-200/80 bg-white p-5 shadow-soft dark:border-[#1D3530] dark:bg-[#172521]';

export default function AdminOverviewPage() {
  const { user } = useAuth();
  const [range, setRange] = useState<'7d' | '30d' | '90d'>('30d');
  const [data, setData] = useState<AdminOverviewResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const [resolveTarget, setResolveTarget] = useState<Report | null>(null);
  const [resolutionNote, setResolutionNote] = useState('');
  const [isResolving, setIsResolving] = useState(false);

  const loadOverview = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const res = await api.get<AdminOverviewResponse>('/admin/overview', { range });
      setData(res);
    } catch (err: any) {
      setError(err.message || 'Failed to load admin overview');
    } finally {
      setIsLoading(false);
    }
  }, [range]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const handleResolveReport = async () => {
    if (!resolveTarget) return;
    setIsResolving(true);
    try {
      await api.patch(`/admin/reports/${resolveTarget.id}/resolve`, {
        status: 'RESOLVED',
        resolution: resolutionNote.trim() || undefined,
      });
      setToast({ type: 'success', text: 'Report resolved successfully.' });
      setResolveTarget(null);
      setResolutionNote('');
      await loadOverview();
    } catch (err: any) {
      setToast({ type: 'error', text: err.message || 'Failed to resolve report' });
    } finally {
      setIsResolving(false);
    }
  };

  const adminName = user?.profile?.firstName || 'Admin';

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl space-y-5">
        <Skeleton className="h-12 w-96 rounded-2xl" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-[20px]" />
          ))}
        </div>
        <div className="grid gap-5 lg:grid-cols-3">
          <Skeleton className="h-72 rounded-[20px]" />
          <Skeleton className="h-72 rounded-[20px]" />
          <Skeleton className="h-72 rounded-[20px]" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className={`${cardClass} mx-auto max-w-2xl text-center py-12`}>
        <AlertCircle className="mx-auto h-8 w-8 text-red-500" />
        <h2 className="mt-3 text-base font-semibold">Unable to load admin overview</h2>
        <p className="mt-1 text-xs text-[#6B7280]">{error}</p>
        <Button size="sm" className="mt-4 bg-[#0E7C66] hover:bg-[#0B6552]" onClick={loadOverview}>
          <RefreshCw className="h-3.5 w-3.5" />
          Retry
        </Button>
      </div>
    );
  }

  const statCards = [
    { label: 'Total Users', value: data.stats.totalUsers, icon: Users, href: '/admin/students' },
    { label: 'Active Users (30d)', value: data.stats.activeUsers, icon: UserCheck, href: '/admin/students' },
    { label: 'Total Skills', value: data.stats.totalSkills, icon: BookOpen, href: '/admin/categories' },
    { label: 'Exchange Requests', value: data.stats.totalExchangeRequests, icon: ArrowLeftRight, href: '/admin/exchanges' },
    { label: 'Completed Exchanges', value: data.stats.completedExchanges, icon: CheckCircle2, href: '/admin/exchanges' },
    { label: 'Open Reports', value: data.stats.openReports, icon: Flag, href: '/admin/reports' },
  ];

  const hasUserGrowth = data.charts.usersGrowth.some((p) => p.newUsers > 0 || p.totalUsers > 0);
  const hasExchanges = data.charts.exchangesByStatus.length > 0;
  const hasSkillsDemand = data.charts.topSkillsByDemand.length > 0;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Greeting & Date Range Filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-[#111827] dark:text-white sm:text-2xl">
            Hi, {adminName}! Here's what's happening on SkillSwap today.
          </h1>
          <p className="mt-0.5 text-xs text-[#6B7280] dark:text-surface-400">
            Live platform metrics, moderation queue, and activity analytics.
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

      {/* Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {statCards.map((s) => (
          <Link key={s.label} to={s.href} className="group">
            <div className={`${cardClass} h-full transition-colors group-hover:border-[#0E7C66]`}>
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-[#6B7280] dark:text-surface-400">
                  {s.label}
                </span>
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#E4F3EF] text-[#0E7C66] dark:bg-[#1D3530] dark:text-[#E4F3EF]">
                  <s.icon className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-2.5 text-2xl font-bold text-[#111827] dark:text-white">
                {s.value}
              </p>
            </div>
          </Link>
        ))}
      </div>

      {/* Charts Row (Recharts) */}
      <div className="grid gap-5 lg:grid-cols-3">
        {/* Users Growth */}
        <div className={cardClass}>
          <h3 className="text-sm font-semibold">Users Growth ({range})</h3>
          <p className="mt-0.5 text-[11px] text-[#6B7280]">Cumulative & new registrations</p>
          <div className="mt-4 h-56">
            {!hasUserGrowth ? (
              <EmptyState icon={Users} title="No users yet" description="Registrations will chart here." className="py-8" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.charts.usersGrowth} margin={{ top: 5, right: 5, left: -24, bottom: 0 }}>
                  <defs>
                    <linearGradient id="adminUserGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0E7C66" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#0E7C66" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} minTickGap={20} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
                  <Tooltip />
                  <Area type="monotone" dataKey="totalUsers" name="Total Users" stroke="#0E7C66" strokeWidth={2} fill="url(#adminUserGrad)" />
                  <Area type="monotone" dataKey="newUsers" name="New Users" stroke="#10B981" strokeWidth={1.5} fill="none" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Exchanges by Status */}
        <div className={cardClass}>
          <h3 className="text-sm font-semibold">Exchanges by Status</h3>
          <p className="mt-0.5 text-[11px] text-[#6B7280]">Current distribution across platform</p>
          <div className="mt-4 h-56">
            {!hasExchanges ? (
              <EmptyState icon={ArrowLeftRight} title="No exchanges yet" description="Exchange requests will chart here." className="py-8" />
            ) : (
              <div className="flex h-full flex-col justify-between">
                <div className="h-44">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={data.charts.exchangesByStatus}
                        dataKey="count"
                        nameKey="status"
                        innerRadius={45}
                        outerRadius={70}
                        paddingAngle={3}
                      >
                        {data.charts.exchangesByStatus.map((entry) => (
                          <Cell
                            key={entry.status}
                            fill={STATUS_COLORS[entry.status] || '#0E7C66'}
                          />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex flex-wrap justify-center gap-2 text-[10px]">
                  {data.charts.exchangesByStatus.map((entry) => (
                    <span key={entry.status} className="inline-flex items-center gap-1">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: STATUS_COLORS[entry.status] || '#0E7C66' }}
                      />
                      {entry.status} ({entry.count})
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Top Skills by Demand */}
        <div className={cardClass}>
          <h3 className="text-sm font-semibold">Top Skills by Demand</h3>
          <p className="mt-0.5 text-[11px] text-[#6B7280]">Learning goals & exchange requests</p>
          <div className="mt-4 h-56">
            {!hasSkillsDemand ? (
              <EmptyState icon={BarChart3} title="No skills demand yet" description="Skills will appear here once added." className="py-8" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.charts.topSkillsByDemand} margin={{ top: 5, right: 5, left: -24, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
                  <Tooltip />
                  <Bar dataKey="demand" name="Demand" fill="#0E7C66" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Row: Activity Feed | Pending Reports | Top Categories */}
      <div className="grid gap-5 lg:grid-cols-3">
        {/* Recent Platform Activity */}
        <div className={cardClass}>
          <div className="flex items-center justify-between mb-3">
            <h3 className="flex items-center gap-2 text-sm font-semibold">
              <Activity className="h-4 w-4 text-[#0E7C66]" />
              Recent Platform Activity
            </h3>
            <Link to="/admin/activity" className="text-xs font-medium text-[#0E7C66] hover:underline">
              View all
            </Link>
          </div>
          {data.recentActivity.length === 0 ? (
            <EmptyState icon={Activity} title="No recent activity" description="Platform actions will appear here." className="py-6" />
          ) : (
            <div className="space-y-2.5">
              {data.recentActivity.slice(0, 5).map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-surface-100 p-2.5 text-xs dark:border-[#1D3530]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold">{item.title}</span>
                    <span className="text-[10px] text-[#6B7280]">
                      {new Date(item.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="mt-0.5 line-clamp-1 text-[#6B7280] dark:text-surface-400">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Pending Reports */}
        <div className={cardClass}>
          <div className="flex items-center justify-between mb-3">
            <h3 className="flex items-center gap-2 text-sm font-semibold">
              <Flag className="h-4 w-4 text-red-500" />
              Pending Reports ({data.stats.openReports})
            </h3>
            <Link to="/admin/reports" className="text-xs font-medium text-[#0E7C66] hover:underline">
              Manage
            </Link>
          </div>
          {data.pendingReports.length === 0 ? (
            <EmptyState icon={Flag} title="No pending reports" description="Moderation queue is clear." className="py-6" />
          ) : (
            <div className="space-y-2.5">
              {data.pendingReports.map((rep) => {
                const targetName = rep.target?.profile
                  ? `${rep.target.profile.firstName} ${rep.target.profile.lastName}`.trim()
                  : rep.target?.email || 'User';
                return (
                  <div
                    key={rep.id}
                    className="flex items-start justify-between gap-2 rounded-xl border border-surface-100 p-2.5 text-xs dark:border-[#1D3530]"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold truncate">{targetName}</span>
                        <Badge variant="warning" className="text-[10px]">{rep.contextType}</Badge>
                      </div>
                      <p className="mt-0.5 line-clamp-1 text-[#6B7280]">{rep.description}</p>
                    </div>
                    <Button
                      size="sm"
                      className="shrink-0 bg-[#0E7C66] hover:bg-[#0B6552] text-[11px] h-7 px-2.5"
                      onClick={() => setResolveTarget(rep)}
                    >
                      Resolve
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Top Categories */}
        <div className={cardClass}>
          <div className="flex items-center justify-between mb-3">
            <h3 className="flex items-center gap-2 text-sm font-semibold">
              <FolderKanban className="h-4 w-4 text-[#0E7C66]" />
              Top Categories
            </h3>
            <Link to="/admin/categories" className="text-xs font-medium text-[#0E7C66] hover:underline">
              Manage
            </Link>
          </div>
          {data.topCategories.length === 0 ? (
            <EmptyState icon={FolderKanban} title="No categories yet" description="Create categories to organize skills." className="py-6" />
          ) : (
            <div className="space-y-3">
              {data.topCategories.map((cat) => (
                <div key={cat.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium">{cat.name}</span>
                    <span className="text-[#6B7280]">{cat.skillsCount} skills ({cat.percentage}%)</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#E4F3EF] dark:bg-[#1D3530]">
                    <div
                      className="h-full rounded-full bg-[#0E7C66] transition-all"
                      style={{ width: `${cat.percentage}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick Resolve Modal */}
      <AdminConfirmDialog
        open={!!resolveTarget}
        onOpenChange={(o) => !o && setResolveTarget(null)}
        title="Resolve Report"
        description={`Resolve report against ${resolveTarget?.target?.email || 'this user'}?`}
        confirmLabel="Mark Resolved"
        isBusy={isResolving}
        onConfirm={handleResolveReport}
      >
        <div className="mt-2">
          <Textarea
            label="Admin Resolution Note (optional)"
            placeholder="Describe action taken..."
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

