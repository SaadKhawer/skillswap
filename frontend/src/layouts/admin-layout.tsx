import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Users, FolderKanban, ArrowLeftRight, Flag,
  Activity, BarChart3, Settings, LogOut, Menu, Bell, Search,
  Sun, Moon, Download, Check, ShieldCheck,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Avatar, Button } from '@/components/ui';
import { useAuth } from '@/hooks/use-auth';
import { useTheme } from '@/hooks/use-theme';
import { useSocket } from '@/hooks/use-socket';
import { api } from '@/lib/api';
import type { Notification, NotificationsPageResponse } from '@/types';

const navItems = [
  { name: 'Overview', href: '/admin', icon: LayoutDashboard },
  { name: 'Students', href: '/admin/students', icon: Users },
  { name: 'Skills and Categories', href: '/admin/categories', icon: FolderKanban },
  { name: 'Exchanges', href: '/admin/exchanges', icon: ArrowLeftRight },
  { name: 'Reports', href: '/admin/reports', icon: Flag },
  { name: 'Activity', href: '/admin/activity', icon: Activity },
  { name: 'Analytics', href: '/admin/analytics', icon: BarChart3 },
  { name: 'Settings', href: '/admin/settings', icon: Settings },
];

const topTabs = [
  { name: 'Overview', href: '/admin' },
  { name: 'Students', href: '/admin/students' },
  { name: 'Reports', href: '/admin/reports' },
];

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const { socket } = useSocket();
  const location = useLocation();
  const navigate = useNavigate();

  const [expanded, setExpanded] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [avatarOpen, setAvatarOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isExporting, setIsExporting] = useState(false);

  const adminName = user?.profile
    ? `${user.profile.firstName} ${user.profile.lastName}`.trim()
    : user?.email || 'Admin';

  const isActive = (href: string) => {
    if (href === '/admin') return location.pathname === '/admin';
    return location.pathname.startsWith(href);
  };

  useEffect(() => {
    api
      .get<NotificationsPageResponse>('/notifications', { limit: '6' })
      .then((res) => {
        setNotifications(res.data);
        setUnreadCount(res.unreadCount);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!socket) return;
    const onNew = (n: Notification) => {
      setNotifications((prev) => [n, ...prev].slice(0, 6));
      setUnreadCount((c) => c + 1);
    };
    socket.on('notification:new', onNew);
    return () => {
      socket.off('notification:new', onNew);
    };
  }, [socket]);

  const markRead = async (id: string) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch {
      // Ignore
    }
  };

  const handleGlobalSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = globalSearch.trim();
    const targetPath = location.pathname.startsWith('/admin/reports')
      ? '/admin/reports'
      : location.pathname.startsWith('/admin/categories')
      ? '/admin/categories'
      : location.pathname.startsWith('/admin/exchanges')
      ? '/admin/exchanges'
      : '/admin/students';
    navigate(q ? `${targetPath}?search=${encodeURIComponent(q)}` : targetPath);
  };

  const getExportResource = (): 'students' | 'exchanges' | 'reports' | 'categories' => {
    if (location.pathname.startsWith('/admin/exchanges')) return 'exchanges';
    if (location.pathname.startsWith('/admin/reports')) return 'reports';
    if (location.pathname.startsWith('/admin/categories')) return 'categories';
    return 'students';
  };

  const handleExportCsv = async () => {
    setIsExporting(true);
    try {
      const resource = getExportResource();
      const token = localStorage.getItem('skillswap_token');
      const baseUrl = import.meta.env.VITE_API_URL || '/api';
      const response = await fetch(`${baseUrl}/admin/export?resource=${resource}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!response.ok) throw new Error('Export failed');
      const csv = await response.text();
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `skillswap-${resource}-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      // Ignore
    } finally {
      setIsExporting(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login');
  };

  return (
    <div className="font-poppins min-h-screen bg-[#F4F8F7] text-[#111827] transition-colors dark:bg-[#0F1B18] dark:text-surface-50">
      {/* SVG ClipPath for Wavy S-Curve Desktop Sidebar */}
      <svg width="0" height="0" className="absolute" aria-hidden="true">
        <defs>
          <clipPath id="admin-wavy-sidebar-clip" clipPathUnits="objectBoundingBox">
            <path d="M 0,0 L 0.84,0 C 0.96,0.16 1,0.34 1,0.5 C 1,0.66 0.96,0.84 0.84,1 L 0,1 Z" />
          </clipPath>
        </defs>
      </svg>

      {/* Desktop Wavy Sidebar */}
      <aside
        style={{ clipPath: 'url(#admin-wavy-sidebar-clip)' }}
        className={cn(
          'hidden md:flex fixed inset-y-0 left-0 z-40 flex-col justify-between bg-[#0E7C66] text-white transition-all duration-300 shadow-elevated',
          expanded ? 'w-[226px] pr-4' : 'w-[82px] pr-2',
        )}
      >
        <div className="flex flex-col flex-1 py-4 px-2.5 overflow-y-auto">
          {/* Hamburger Toggle as first item */}
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            title={expanded ? 'Collapse sidebar' : 'Expand sidebar'}
            className={cn(
              'mb-4 flex h-11 items-center gap-3 rounded-2xl text-white transition-colors hover:bg-white/15',
              expanded ? 'px-3' : 'justify-center',
            )}
          >
            <Menu className="h-5 w-5 shrink-0" />
            {expanded && (
              <span className="text-sm font-bold tracking-tight whitespace-nowrap">
                SkillSwap Admin
              </span>
            )}
          </button>

          {/* Navigation Items (vertically centered) */}
          <nav className="my-auto space-y-1.5">
            {navItems.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  title={!expanded ? item.name : undefined}
                  className={cn(
                    'flex h-11 items-center gap-3 rounded-2xl text-xs font-medium transition-all',
                    expanded ? 'px-3' : 'justify-center',
                    active
                      ? 'bg-white text-[#0E7C66] shadow-md font-semibold'
                      : 'text-white/85 hover:bg-white/15 hover:text-white',
                  )}
                >
                  <item.icon className="h-5 w-5 shrink-0" />
                  {expanded && <span className="truncate">{item.name}</span>}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Logout */}
        <div className="px-2.5 pb-5">
          <button
            type="button"
            onClick={handleLogout}
            title={!expanded ? 'Logout' : undefined}
            className={cn(
              'flex h-11 w-full items-center gap-3 rounded-2xl text-xs font-medium text-white/85 transition-colors hover:bg-white/15 hover:text-white',
              expanded ? 'px-3' : 'justify-center',
            )}
          >
            <LogOut className="h-5 w-5 shrink-0" />
            {expanded && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Fixed Bottom Icon Bar (No Wave) */}
      <nav className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-around border-t border-[#0B6552] bg-[#0E7C66] px-2 py-2 text-white md:hidden">
        {navItems.slice(0, 6).map((item) => {
          const active = isActive(item.href);
          return (
            <Link
              key={item.name}
              to={item.href}
              title={item.name}
              className={cn(
                'flex h-10 w-10 items-center justify-center rounded-xl transition-colors',
                active ? 'bg-white text-[#0E7C66] shadow-soft' : 'text-white/80 hover:bg-white/15',
              )}
            >
              <item.icon className="h-5 w-5" />
            </Link>
          );
        })}
        <button
          type="button"
          onClick={handleLogout}
          title="Logout"
          className="flex h-10 w-10 items-center justify-center rounded-xl text-white/80 hover:bg-white/15"
        >
          <LogOut className="h-5 w-5" />
        </button>
      </nav>

      {/* Main Content Wrapper */}
      <div
        className={cn(
          'min-h-screen pb-20 transition-all duration-300 md:pb-8',
          expanded ? 'md:pl-[226px]' : 'md:pl-[82px]',
        )}
      >
        {/* Top Bar */}
        <header className="sticky top-0 z-30 border-b border-surface-200/70 bg-white/90 px-4 py-3 backdrop-blur-md dark:border-[#1D3530] dark:bg-[#172521]/90 lg:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Left Tabs */}
            <div className="flex items-center gap-1.5">
              <div className="mr-2 flex h-8 w-8 items-center justify-center rounded-xl bg-[#0E7C66] text-white md:hidden">
                <ShieldCheck className="h-4 w-4" />
              </div>
              {topTabs.map((tab) => {
                const active = isActive(tab.href);
                return (
                  <Link
                    key={tab.name}
                    to={tab.href}
                    className={cn(
                      'rounded-xl px-2 py-1 text-[11px] font-semibold transition-colors sm:px-3 sm:py-1.5 sm:text-xs',
                      active
                        ? 'bg-[#E4F3EF] text-[#0E7C66] dark:bg-[#1D3530] dark:text-[#E4F3EF]'
                        : 'text-[#6B7280] hover:text-[#111827] dark:text-surface-400 dark:hover:text-white',
                    )}
                  >
                    {tab.name}
                  </Link>
                );
              })}
            </div>

            {/* Global Search */}
            <form onSubmit={handleGlobalSearch} className="hidden flex-1 max-w-xs sm:block lg:max-w-sm">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[#6B7280]" />
                <input
                  type="text"
                  value={globalSearch}
                  onChange={(e) => setGlobalSearch(e.target.value)}
                  placeholder="Search users, skills, reports"
                  className="h-9 w-full rounded-xl border border-surface-200 bg-[#F4F8F7] pl-9 pr-3 text-xs text-[#111827] placeholder:text-[#6B7280] focus:border-[#0E7C66] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0E7C66]/20 dark:border-[#1D3530] dark:bg-[#0F1B18] dark:text-white"
                />
              </div>
            </form>

            {/* Right Controls */}
            <div className="flex items-center gap-2">
              {/* Light/Dark Switch */}
              <div className="inline-flex rounded-full border border-surface-200 bg-[#F4F8F7] p-0.5 dark:border-[#1D3530] dark:bg-[#0F1B18]">
                <button
                  type="button"
                  onClick={() => setTheme('light')}
                  aria-label="Light mode"
                  className={cn(
                    'inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-medium transition-colors',
                    theme === 'light'
                      ? 'bg-[#0E7C66] text-white shadow-soft'
                      : 'text-[#6B7280] hover:text-[#111827] dark:text-surface-400',
                  )}
                >
                  <Sun className="h-3 w-3" />
                  <span className="hidden sm:inline">Light</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTheme('dark')}
                  aria-label="Dark mode"
                  className={cn(
                    'inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-medium transition-colors',
                    theme === 'dark'
                      ? 'bg-[#0E7C66] text-white shadow-soft'
                      : 'text-[#6B7280] hover:text-[#111827] dark:text-surface-400',
                  )}
                >
                  <Moon className="h-3 w-3" />
                  <span className="hidden sm:inline">Dark</span>
                </button>
              </div>

              {/* Admin Notifications Bell */}
              <div className="relative">
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => setNotifOpen((o) => !o)}
                  aria-label="Admin notifications"
                  className="relative rounded-xl text-[#6B7280] dark:text-surface-300"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </Button>

                {notifOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setNotifOpen(false)} />
                    <div className="absolute right-0 z-50 mt-2 w-[calc(100vw-2rem)] max-w-80 rounded-[20px] border border-surface-200 bg-white p-3.5 shadow-modal dark:border-[#1D3530] dark:bg-[#172521] sm:w-80">
                      <div className="flex items-center justify-between border-b border-surface-100 pb-2 dark:border-[#1D3530]">
                        <span className="text-xs font-semibold">
                          Admin Notifications ({unreadCount})
                        </span>
                        <Link
                          to="/admin/reports"
                          onClick={() => setNotifOpen(false)}
                          className="text-[11px] font-medium text-[#0E7C66] hover:underline"
                        >
                          Reports
                        </Link>
                      </div>
                      <div className="mt-2 max-h-64 space-y-1.5 overflow-y-auto">
                        {notifications.length === 0 ? (
                          <p className="py-6 text-center text-xs text-[#6B7280]">
                            No notifications yet.
                          </p>
                        ) : (
                          notifications.map((n) => (
                            <div
                              key={n.id}
                              className={cn(
                                'flex items-start justify-between gap-2 rounded-xl p-2 text-xs',
                                n.read
                                  ? 'bg-transparent'
                                  : 'bg-[#E4F3EF]/70 dark:bg-[#1D3530]',
                              )}
                            >
                              <div className="min-w-0">
                                <p className="font-semibold">{n.title}</p>
                                <p className="mt-0.5 line-clamp-2 text-[#6B7280] dark:text-surface-400">
                                  {n.content}
                                </p>
                              </div>
                              {!n.read && (
                                <button
                                  onClick={() => markRead(n.id)}
                                  className="shrink-0 rounded p-1 text-[#0E7C66] hover:bg-[#E4F3EF]"
                                  title="Mark as read"
                                >
                                  <Check className="h-3 w-3" />
                                </button>
                              )}
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Settings Icon */}
              <Link to="/admin/settings">
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Admin settings"
                  className="hidden rounded-xl text-[#6B7280] dark:text-surface-300 sm:inline-flex"
                >
                  <Settings className="h-4 w-4" />
                </Button>
              </Link>

              {/* Export CSV */}
              <Button
                variant="outline"
                size="sm"
                onClick={handleExportCsv}
                disabled={isExporting}
                className="rounded-xl text-xs dark:border-[#1D3530] dark:bg-[#0F1B18] dark:text-surface-200"
              >
                <Download className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">
                  {isExporting ? 'Exporting...' : 'Export CSV'}
                </span>
              </Button>

              {/* Admin Avatar Menu */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setAvatarOpen((o) => !o)}
                  className="flex items-center gap-2 rounded-xl p-1 hover:bg-surface-100 dark:hover:bg-[#1D3530]"
                >
                  <Avatar src={user?.profile?.avatar} alt={adminName} size="sm" />
                </button>
                {avatarOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setAvatarOpen(false)} />
                    <div className="absolute right-0 z-50 mt-2 w-52 rounded-[20px] border border-surface-200 bg-white p-2 shadow-modal dark:border-[#1D3530] dark:bg-[#172521]">
                      <div className="border-b border-surface-100 px-3 py-2 dark:border-[#1D3530]">
                        <p className="truncate text-xs font-semibold">{adminName}</p>
                        <p className="truncate text-[11px] text-[#6B7280]">{user?.email}</p>
                      </div>
                      <Link
                        to="/admin/analytics"
                        onClick={() => setAvatarOpen(false)}
                        className="mt-1 flex items-center gap-2 rounded-xl px-3 py-2 text-xs hover:bg-[#E4F3EF] dark:hover:bg-[#1D3530] md:hidden"
                      >
                        <BarChart3 className="h-3.5 w-3.5" />
                        Analytics
                      </Link>
                      <Link
                        to="/admin/settings"
                        onClick={() => setAvatarOpen(false)}
                        className="mt-1 flex items-center gap-2 rounded-xl px-3 py-2 text-xs hover:bg-[#E4F3EF] dark:hover:bg-[#1D3530]"
                      >
                        <Settings className="h-3.5 w-3.5" />
                        Settings
                      </Link>
                      <button
                        onClick={handleLogout}
                        className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        Logout
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </header>

        <main className="p-3 sm:p-4 lg:p-6">{children}</main>
      </div>
    </div>
  );
}

