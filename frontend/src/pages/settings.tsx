import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  Sun, Moon, Lock, UserCheck, LogOut, Eye, EyeOff,
  CheckCircle2, AlertCircle, Bell, ArrowLeftRight, Edit3, Mail,
} from 'lucide-react';
import {
  Avatar, Badge, Button, Card, CardContent, CardHeader, CardTitle, Input,
} from '@/components/ui';
import { AvatarUpload } from '@/components/profile/avatar-upload';
import { useAuth } from '@/hooks/use-auth';
import { useTheme } from '@/hooks/use-theme';
import { api } from '@/lib/api';
import type { EmailLog } from '@/types';

export default function SettingsPage() {
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [emailNotifications, setEmailNotifications] = useState(true);
  const [smtpConfigured, setSmtpConfigured] = useState(false);
  const [emailLogs, setEmailLogs] = useState<EmailLog[]>([]);
  const [isLoadingEmail, setIsLoadingEmail] = useState(true);
  const [isSavingEmailPref, setIsSavingEmailPref] = useState(false);
  const [emailNotice, setEmailNotice] = useState('');
  const [avatarStatus, setAvatarStatus] = useState<{ error?: string; success?: string }>({});

  useEffect(() => {
    api
      .get<{ smtpConfigured: boolean; emailNotifications: boolean; logs: EmailLog[] }>(
        '/profile/me/email-logs',
      )
      .then((res) => {
        setEmailNotifications(res.emailNotifications);
        setSmtpConfigured(res.smtpConfigured);
        setEmailLogs(res.logs);
      })
      .catch(() => {})
      .finally(() => setIsLoadingEmail(false));
  }, []);

  const handleToggleEmailNotifications = async () => {
    const nextValue = !emailNotifications;
    setIsSavingEmailPref(true);
    setEmailNotice('');
    try {
      const res = await api.patch<{ emailNotifications: boolean }>('/profile/me/email-preferences', {
        emailNotifications: nextValue,
      });
      setEmailNotifications(res.emailNotifications);
      setEmailNotice(
        res.emailNotifications
          ? 'Email notifications enabled.'
          : 'Email notifications paused. You will still receive in-app notifications.',
      );
    } catch {
      setEmailNotice('Could not update email preferences.');
    } finally {
      setIsSavingEmailPref(false);
    }
  };

  const fullName = user?.profile
    ? `${user.profile.firstName} ${user.profile.lastName}`
    : user?.email || 'Student';

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!currentPassword) {
      setError('Please enter your current password.');
      return;
    }
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await api.post<{
        message: string;
        accessToken?: string;
        refreshToken?: string;
      }>('/auth/change-password', {
        currentPassword,
        newPassword,
      });

      if (res.accessToken && res.refreshToken) {
        localStorage.setItem('skillswap_token', res.accessToken);
        localStorage.setItem('skillswap_refresh', res.refreshToken);
      }

      setSuccess(res.message || 'Password updated successfully.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      setError(err.message || 'Failed to update password.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-surface-900 dark:text-surface-100">Settings</h1>
        <p className="mt-1 text-sm text-surface-500 dark:text-surface-400">
          Manage your account security, appearance preferences, and profile shortcuts.
        </p>
      </div>

      {/* Account Overview */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <UserCheck className="h-4 w-4 text-primary-600" />
            <CardTitle className="text-base">Account Overview</CardTitle>
          </div>
          <Link to="/app/profile/edit">
            <Button variant="outline" size="sm" className="gap-1.5">
              <Edit3 className="h-3.5 w-3.5" /> Edit Profile
            </Button>
          </Link>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3.5">
              <Avatar
                src={user?.profile?.avatar}
                alt={fullName}
                size="lg"
              />
              <div>
                <p className="text-sm font-semibold text-surface-900 dark:text-surface-100">
                  {fullName}
                </p>
                <p className="text-xs text-surface-500 dark:text-surface-400">{user?.email}</p>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <Badge variant="default">{user?.role || 'STUDENT'}</Badge>
                  <Badge variant="success">{user?.status || 'ACTIVE'}</Badge>
                  {user?.profile?.university && (
                    <span className="text-xs text-surface-500 dark:text-surface-400">
                      {user.profile.university}
                    </span>
                  )}
                </div>
              </div>
            </div>
            {user?.createdAt && (
              <p className="text-xs text-surface-400">
                Member since {new Date(user.createdAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
              </p>
            )}
          </div>

          <div className="rounded-xl border border-surface-200 p-4 dark:border-surface-800">
            <div className="mb-3">
              <p className="text-sm font-medium text-surface-900 dark:text-surface-100">
                Profile Picture
              </p>
              <p className="text-xs text-surface-500 dark:text-surface-400">
                Add or update your photo so fellow students can recognize you in matches, chats, and sessions.
              </p>
            </div>
            <AvatarUpload
              src={user?.profile?.avatar}
              alt={fullName}
              size="lg"
              onStatus={setAvatarStatus}
            />
            {avatarStatus.error && (
              <div className="mt-3 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{avatarStatus.error}</span>
              </div>
            )}
            {avatarStatus.success && (
              <div className="mt-3 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{avatarStatus.success}</span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Appearance */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              {theme === 'dark' ? (
                <Moon className="h-4 w-4 text-primary-600" />
              ) : (
                <Sun className="h-4 w-4 text-primary-600" />
              )}
              Appearance
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-xs text-surface-500 dark:text-surface-400">
              Choose how SkillSwap looks across your student dashboard and workspace.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setTheme('light')}
                className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-sm font-medium transition-all ${
                  theme === 'light'
                    ? 'border-primary-600 bg-primary-50 text-primary-700 shadow-xs'
                    : 'border-surface-200 text-surface-600 hover:bg-surface-50 dark:border-surface-700 dark:text-surface-300 dark:hover:bg-surface-800'
                }`}
              >
                <Sun className="h-4 w-4" />
                Light
              </button>
              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-sm font-medium transition-all ${
                  theme === 'dark'
                    ? 'border-primary-500 bg-primary-950/50 text-primary-300 shadow-xs'
                    : 'border-surface-200 text-surface-600 hover:bg-surface-50 dark:border-surface-700 dark:text-surface-300 dark:hover:bg-surface-800'
                }`}
              >
                <Moon className="h-4 w-4" />
                Dark
              </button>
            </div>
          </CardContent>
        </Card>

        {/* Quick Shortcuts & Session */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Workspace & Session</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Link
              to="/app/notifications"
              className="flex items-center justify-between rounded-xl border border-surface-200 px-3.5 py-2.5 text-sm text-surface-700 transition-colors hover:bg-surface-50 dark:border-surface-700 dark:text-surface-200 dark:hover:bg-surface-800"
            >
              <span className="flex items-center gap-2.5">
                <Bell className="h-4 w-4 text-primary-600" />
                Notifications Center
              </span>
              <span className="text-xs text-surface-400">View</span>
            </Link>
            <Link
              to="/app/requests"
              className="flex items-center justify-between rounded-xl border border-surface-200 px-3.5 py-2.5 text-sm text-surface-700 transition-colors hover:bg-surface-50 dark:border-surface-700 dark:text-surface-200 dark:hover:bg-surface-800"
            >
              <span className="flex items-center gap-2.5">
                <ArrowLeftRight className="h-4 w-4 text-primary-600" />
                Exchange Requests
              </span>
              <span className="text-xs text-surface-400">Manage</span>
            </Link>
            <Button
              type="button"
              variant="outline"
              onClick={logout}
              className="w-full justify-center gap-2 border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700 dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-950/30"
            >
              <LogOut className="h-4 w-4" />
              Sign out of SkillSwap
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Password Security */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-primary-600" />
            <CardTitle className="text-base">Change Password</CardTitle>
          </div>
          <button
            type="button"
            onClick={() => setShowPasswords((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-surface-500 hover:text-surface-700 dark:text-surface-400 dark:hover:text-surface-200"
          >
            {showPasswords ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            {showPasswords ? 'Hide' : 'Show'} passwords
          </button>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleChangePassword} className="space-y-4">
            {error && (
              <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
            {success && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{success}</span>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-surface-700 dark:text-surface-300">
                  Current Password
                </label>
                <Input
                  type={showPasswords ? 'text' : 'password'}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                  autoComplete="current-password"
                  required
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-surface-700 dark:text-surface-300">
                  New Password
                </label>
                <Input
                  type={showPasswords ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  autoComplete="new-password"
                  minLength={8}
                  maxLength={72}
                  required
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-surface-700 dark:text-surface-300">
                  Confirm New Password
                </label>
                <Input
                  type={showPasswords ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  autoComplete="new-password"
                  minLength={8}
                  maxLength={72}
                  required
                />
              </div>
            </div>

            <div className="flex justify-end">
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Updating...' : 'Update Password'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Email Notifications (Nodemailer) */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Mail className="h-4 w-4 text-primary-600" />
            <CardTitle className="text-base">Email Notifications</CardTitle>
          </div>
          <Badge variant={smtpConfigured ? 'success' : 'secondary'}>
            {smtpConfigured ? 'SMTP Active' : 'SMTP Not Configured'}
          </Badge>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-3 rounded-xl border border-surface-200 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-surface-800">
            <div>
              <p className="text-sm font-medium text-surface-900 dark:text-surface-100">
                Receive Email Alerts
              </p>
              <p className="text-xs text-surface-500 dark:text-surface-400">
                Get email alerts for new skill exchange requests, session schedules, Jitsi video links, and reviews.
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              variant={emailNotifications ? 'default' : 'outline'}
              onClick={handleToggleEmailNotifications}
              disabled={isLoadingEmail || isSavingEmailPref}
            >
              {isSavingEmailPref
                ? 'Saving...'
                : emailNotifications
                  ? 'Enabled'
                  : 'Paused — Enable'}
            </Button>
          </div>

          {emailNotice && (
            <p className="text-xs font-medium text-primary-600 dark:text-primary-400">
              {emailNotice}
            </p>
          )}

          {!isLoadingEmail && emailLogs.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-surface-400">
                Recent Email Delivery History
              </p>
              <div className="divide-y divide-surface-100 rounded-xl border border-surface-100 dark:divide-surface-800 dark:border-surface-800">
                {emailLogs.slice(0, 5).map((log) => (
                  <div
                    key={log.id}
                    className="flex flex-col gap-1 px-3.5 py-2.5 text-xs sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-surface-800 dark:text-surface-200">
                        {log.subject}
                      </p>
                      <p className="text-[11px] text-surface-400">
                        {log.eventType} · {new Date(log.createdAt).toLocaleString()}
                        {log.error ? ` · ${log.error}` : ''}
                      </p>
                    </div>
                    <Badge
                      variant={
                        log.status === 'SENT'
                          ? 'success'
                          : log.status === 'FAILED'
                            ? 'destructive'
                            : 'secondary'
                      }
                      className="w-fit shrink-0 text-[10px]"
                    >
                      {log.status}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
