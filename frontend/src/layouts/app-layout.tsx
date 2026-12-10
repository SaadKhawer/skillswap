import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutGrid, User, PieChart, Bell, Calendar, Folder, FileText, MessageSquare,
  Settings, LogOut, Repeat2, Menu, X, Check, Search, Sun, Moon, Download, Plus,
  Workflow, Layers, Users, Star, Award, Coins,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button, Avatar } from '@/components/ui';
import { AiCopilotWidget } from '@/components/ai/ai-copilot-widget';
import { useAuth } from '@/hooks/use-auth';
import { useTheme } from '@/hooks/use-theme';
import { useSocket } from '@/hooks/use-socket';
import { api } from '@/lib/api';
import type { Notification } from '@/types';

const sidebarItems = [
  { name: 'Dashboard', href: '/app', icon: LayoutGrid },
  { name: 'Profile', href: '/app/profile', icon: User },
  { name: 'Analytics', href: '/app/matches', icon: PieChart, badge: 'PRO' },
  { name: 'Notifications', href: '/app/requests', icon: Bell },
  { name: 'Calendar', href: '/app/sessions', icon: Calendar },
  { name: 'Files', href: '/app/browse', icon: Folder },
  { name: 'Documents', href: '/app/skills', icon: FileText },
  { name: 'Awards', href: '/app/achievements', icon: Award },
  { name: 'Chat', href: '/app/messages', icon: MessageSquare },
];

const topTabs = [
  { name: 'Dashboard', href: '/app', icon: LayoutGrid },
  { name: 'Workflows', href: '/app/requests', icon: Workflow },
  { name: 'Integrations', href: '/app/matches', icon: Layers },
  { name: 'Credits & Awards', href: '/app/achievements', icon: Award },
];

interface SidebarProps {
  open: boolean;
  onClose: () => void;
  onLogout: () => void;
}

function Sidebar({ open, onClose, onLogout }: SidebarProps) {
  const location = useLocation();

  const isActive = (href: string) => {
    if (href === '/app') return location.pathname === '/app';
    return location.pathname.startsWith(href);
  };

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/30 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Curved primary vertical sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex flex-col justify-between bg-primary-600 text-white shadow-elevated transition-transform duration-200',
          'w-64 rounded-r-[28px] lg:w-[78px] lg:translate-x-0 lg:rounded-r-[32px]',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        {/* Top brand */}
        <div className="flex h-16 items-center justify-between px-4 lg:justify-center">
          <Link
            to="/app"
            onClick={onClose}
            className="flex items-center gap-2.5"
            title="SkillSwap"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-sm">
              <Repeat2 className="h-5 w-5 text-white" />
            </div>
            <span className="text-base font-bold tracking-tight lg:hidden">SkillSwap</span>
          </Link>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-white/80 hover:bg-white/10 lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation icons */}
        <nav className="flex-1 overflow-y-auto px-3 py-3">
          <ul className="space-y-1.5">
            {sidebarItems.map((item) => {
              const active = isActive(item.href);
              return (
                <li key={item.name}>
                  <Link
                    to={item.href}
                    onClick={onClose}
                    title={item.name}
                    className={cn(
                      'group relative flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium transition-all lg:justify-center lg:px-0 lg:py-3',
                      active
                        ? 'bg-white text-primary-600 shadow-md'
                        : 'text-primary-100 hover:bg-white/15 hover:text-white',
                    )}
                  >
                    <item.icon className="h-5 w-5 shrink-0" />
                    <span className="lg:hidden">{item.name}</span>
                    {item.badge && (
                      <span
                        className={cn(
                          'ml-auto rounded-full px-1.5 py-0.5 text-[9px] font-bold tracking-wide lg:absolute lg:-right-0.5 lg:-top-0.5',
                          active
                            ? 'bg-emerald-500 text-white'
                            : 'bg-emerald-400 text-surface-900',
                        )}
                      >
                        {item.badge}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Bottom actions */}
        <div className="border-t border-white/15 px-3 py-3 space-y-1.5">
          <Link
            to="/app/reviews"
            onClick={onClose}
            title="Reviews & Ratings"
            className={cn(
              'flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium transition-all lg:justify-center lg:px-0 lg:py-2.5',
              isActive('/app/reviews')
                ? 'bg-white text-primary-600 shadow-md'
                : 'text-primary-100 hover:bg-white/15 hover:text-white',
            )}
          >
            <Star className="h-5 w-5 shrink-0" />
            <span className="lg:hidden">Reviews</span>
          </Link>
          <Link
            to="/app/students"
            onClick={onClose}
            title="Find Students"
            className={cn(
              'flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium transition-all lg:justify-center lg:px-0 lg:py-2.5',
              isActive('/app/students')
                ? 'bg-white text-primary-600 shadow-md'
                : 'text-primary-100 hover:bg-white/15 hover:text-white',
            )}
          >
            <Users className="h-5 w-5 shrink-0" />
            <span className="lg:hidden">Find Students</span>
          </Link>
          <Link
            to="/app/settings"
            onClick={onClose}
            title="Settings"
            className={cn(
              'flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium transition-all lg:justify-center lg:px-0 lg:py-2.5',
              isActive('/app/settings')
                ? 'bg-white text-primary-600 shadow-md'
                : 'text-primary-100 hover:bg-white/15 hover:text-white',
            )}
          >
            <Settings className="h-5 w-5 shrink-0" />
            <span className="lg:hidden">Settings</span>
          </Link>
          <button
            onClick={onLogout}
            title="Sign out"
            className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium text-primary-100 transition-all hover:bg-white/15 hover:text-white lg:justify-center lg:px-0 lg:py-2.5"
          >
            <LogOut className="h-5 w-5 shrink-0" />
            <span className="lg:hidden">Sign out</span>
          </button>
        </div>
      </aside>
    </>
  );
}

function TopBar({ onMenuClick }: { onMenuClick: () => void }) {
  const { user } = useAuth();
  const { theme, setTheme } = useTheme();
  const { socket } = useSocket();
  const location = useLocation();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isExporting, setIsExporting] = useState(false);

  const displayName = user?.profile
    ? `${user.profile.firstName} ${user.profile.lastName}`.trim()
    : user?.email || 'Student';

  const loadNotifications = async () => {
    try {
      const res = await api.get<{ data: Notification[]; unreadCount: number }>(
        '/dashboard/notifications',
        { limit: '6' },
      );
      setNotifications(res.data);
      setUnreadCount(res.unreadCount);
    } catch {
      // Ignore if unauthenticated
    }
  };

  useEffect(() => {
    if (user) {
      loadNotifications();
    }
  }, [user]);

  useEffect(() => {
    if (!socket) return;
    const onNewNotif = (notif: Notification) => {
      setNotifications((prev) => [notif, ...prev].slice(0, 6));
      setUnreadCount((c) => c + 1);
    };
    socket.on('notification:new', onNewNotif);
    return () => {
      socket.off('notification:new', onNewNotif);
    };
  }, [socket]);

  const markAsRead = async (id: string) => {
    try {
      await api.patch(`/dashboard/notifications/${id}/read`);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch {
      // Ignore
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) {
      navigate('/app/browse');
      return;
    }
    navigate(`/app/browse?search=${encodeURIComponent(q)}`);
  };

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const data = await api.get('/dashboard/summary');
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `skillswap-export-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      // Ignore
    } finally {
      setIsExporting(false);
    }
  };

  const isTabActive = (href: string) => {
    if (href === '/app') return location.pathname === '/app';
    return location.pathname.startsWith(href);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-surface-100 bg-white/85 px-4 py-2.5 backdrop-blur-md dark:border-surface-800 dark:bg-surface-900/85 lg:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Left: Mobile menu + Top Tabs */}
        <div className="flex items-center gap-3">
          <button
            onClick={onMenuClick}
            className="rounded-xl p-2 text-surface-500 hover:bg-surface-100 dark:text-surface-400 dark:hover:bg-surface-800 lg:hidden"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          <nav className="hidden items-center gap-1 md:flex">
            {topTabs.map((tab) => {
              const active = isTabActive(tab.href);
              return (
                <Link
                  key={tab.name}
                  to={tab.href}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors',
                    active
                      ? 'bg-surface-100 text-surface-900 dark:bg-surface-800 dark:text-white'
                      : 'text-surface-500 hover:text-surface-900 dark:text-surface-400 dark:hover:text-white',
                  )}
                >
                  <tab.icon className="h-3.5 w-3.5" />
                  {tab.name}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Center: Search Bar */}
        <form onSubmit={handleSearch} className="hidden flex-1 max-w-xs sm:block lg:max-w-sm">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-surface-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search or type command"
              className="h-8 w-full rounded-xl border border-surface-200 bg-surface-50/80 pl-8 pr-3 text-xs text-surface-900 placeholder:text-surface-400 focus:border-primary-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-500/20 dark:border-surface-700 dark:bg-surface-800 dark:text-surface-100 dark:focus:bg-surface-800"
            />
          </div>
        </form>

        {/* Right: Theme Toggle, Credits, Search, Bell, Settings, Export, Add New, Avatar */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Mobile quick search shortcut */}
          <Link to="/app/browse" className="sm:hidden">
            <Button
              variant="ghost"
              size="icon-sm"
              className="rounded-xl text-surface-500 dark:text-surface-400"
              aria-label="Browse skills"
            >
              <Search className="h-4 w-4" />
            </Button>
          </Link>

          {/* Compact mobile Light/Dark toggle */}
          <button
            type="button"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-surface-200 bg-surface-50 text-surface-600 transition-colors hover:bg-surface-100 dark:border-surface-700 dark:bg-surface-800 dark:text-surface-300 sm:hidden"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {/* Desktop Light / Dark Toggle */}
          <div className="hidden items-center rounded-full border border-surface-200 bg-surface-50 p-0.5 dark:border-surface-700 dark:bg-surface-800 sm:inline-flex">
            <button
              type="button"
              onClick={() => setTheme('light')}
              className={cn(
                'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors',
                theme === 'light'
                  ? 'bg-primary-600 text-white shadow-soft'
                  : 'text-surface-500 hover:text-surface-900 dark:text-surface-400',
              )}
            >
              <Sun className="h-3 w-3" />
              Light
            </button>
            <button
              type="button"
              onClick={() => setTheme('dark')}
              className={cn(
                'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors',
                theme === 'dark'
                  ? 'bg-primary-600 text-white shadow-soft'
                  : 'text-surface-500 hover:text-surface-900 dark:text-surface-400',
              )}
            >
              <Moon className="h-3 w-3" />
              Dark
            </button>
          </div>

          {/* Skill Credits Pill (visible on mobile & desktop) */}
          <Link
            to="/app/achievements"
            title="Skill Credits & Badges"
            className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-1 text-[11px] font-semibold text-amber-800 transition-colors hover:bg-amber-100 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300 sm:gap-1.5 sm:px-2.5"
          >
            <Coins className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
            <span>
              {user?.skillCredits ?? 3}
              <span className="hidden sm:inline"> Credits</span>
            </span>
          </Link>

          {/* Notification Bell */}
          <div className="relative">
            <Button
              variant="ghost"
              size="icon-sm"
              className="relative rounded-xl text-surface-500 dark:text-surface-400"
              onClick={() => setNotifOpen((o) => !o)}
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold text-white">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </Button>

            {notifOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setNotifOpen(false)} />
                <div className="absolute right-0 z-50 mt-2 w-[calc(100vw-2rem)] max-w-80 rounded-2xl border border-surface-200 bg-white p-3 shadow-modal dark:border-surface-800 dark:bg-surface-900 sm:w-80">
                  <div className="flex items-center justify-between border-b border-surface-100 pb-2 dark:border-surface-800">
                    <span className="text-xs font-semibold text-surface-900 dark:text-surface-50">
                      Notifications ({unreadCount} unread)
                    </span>
                    <Link
                      to="/app/notifications"
                      onClick={() => setNotifOpen(false)}
                      className="text-[11px] font-medium text-primary-600 hover:underline"
                    >
                      View all
                    </Link>
                  </div>
                  <div className="mt-2 max-h-72 space-y-1.5 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="py-6 text-center text-xs text-surface-400">
                        No notifications yet.
                      </p>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          className={cn(
                            'flex items-start justify-between gap-2 rounded-xl p-2 text-xs',
                            n.read
                              ? 'bg-white dark:bg-surface-900'
                              : 'bg-primary-50/60 dark:bg-primary-950/40',
                          )}
                        >
                          <div className="min-w-0">
                            <p className="font-medium text-surface-900 dark:text-surface-100">
                              {n.title}
                            </p>
                            <p className="mt-0.5 line-clamp-2 text-surface-500 dark:text-surface-400">
                              {n.content}
                            </p>
                          </div>
                          {!n.read && (
                            <button
                              onClick={() => markAsRead(n.id)}
                              className="shrink-0 rounded p-1 text-primary-600 hover:bg-primary-100"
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

          {/* Settings */}
          <Link to="/app/settings">
            <Button
              variant="ghost"
              size="icon-sm"
              className="hidden rounded-xl text-surface-500 dark:text-surface-400 sm:inline-flex"
              aria-label="Settings"
            >
              <Settings className="h-4 w-4" />
            </Button>
          </Link>

          {/* Export data */}
          <Button
            variant="outline"
            size="sm"
            onClick={handleExport}
            disabled={isExporting}
            className="hidden rounded-xl text-xs xl:inline-flex dark:border-surface-700 dark:bg-surface-800 dark:text-surface-200"
          >
            <Download className="h-3.5 w-3.5" />
            {isExporting ? 'Exporting...' : 'Export data'}
          </Button>

          {/* Add new primary button */}
          <Link to="/app/skills/new">
            <Button size="sm" className="rounded-xl text-xs bg-surface-900 hover:bg-surface-800 dark:bg-primary-600 dark:hover:bg-primary-700">
              <Plus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Add new</span>
            </Button>
          </Link>

          <Link
            to="/app/profile"
            className="ml-1 flex items-center hover:opacity-80 transition-opacity"
            title={displayName}
          >
            <Avatar src={user?.profile?.avatar} alt={displayName} size="sm" />
          </Link>
        </div>
      </div>
    </header>
  );
}

export function AppLayout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-surface-50/70 dark:bg-surface-950">
      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onLogout={handleLogout}
      />

      <div className="lg:pl-[78px]">
        <TopBar onMenuClick={() => setSidebarOpen(true)} />
        <main className="p-3 sm:p-4 lg:p-6">
          {children}
        </main>
      </div>
      <AiCopilotWidget />
    </div>
  );
}
