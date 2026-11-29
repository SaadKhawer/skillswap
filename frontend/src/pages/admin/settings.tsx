import { ShieldCheck, Lock, UserCheck } from 'lucide-react';
import { Badge } from '@/components/ui';
import { useAuth } from '@/hooks/use-auth';

const cardClass =
  'rounded-[20px] border border-surface-200/80 bg-white p-5 shadow-soft dark:border-[#1D3530] dark:bg-[#172521]';

export default function AdminSettingsPage() {
  const { user } = useAuth();

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div>
        <h1 className="text-xl font-bold">Admin Settings & Security</h1>
        <p className="mt-0.5 text-xs text-[#6B7280] dark:text-surface-400">
          Administrator session details, active-user rules, and security enforcement status.
        </p>
      </div>

      <div className={cardClass}>
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E4F3EF] text-[#0E7C66] dark:bg-[#1D3530]">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold">{user?.email}</p>
            <div className="mt-0.5 flex items-center gap-2">
              <Badge variant="default" className="bg-[#0E7C66]">{user?.role}</Badge>
              <Badge variant="success">{user?.status}</Badge>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <div className={cardClass}>
          <div className="flex items-center gap-2 mb-2">
            <UserCheck className="h-4 w-4 text-[#0E7C66]" />
            <h3 className="text-sm font-semibold">Active User Criteria</h3>
          </div>
          <p className="text-xs leading-relaxed text-[#6B7280] dark:text-surface-400">
            Users are counted as active when their account status is ACTIVE and they have logged in, refreshed their token, sent a message, updated an exchange request, or completed a session within the last 30 days.
          </p>
        </div>

        <div className={cardClass}>
          <div className="flex items-center gap-2 mb-2">
            <Lock className="h-4 w-4 text-[#0E7C66]" />
            <h3 className="text-sm font-semibold">Security Controls</h3>
          </div>
          <ul className="space-y-1.5 text-xs text-[#6B7280] dark:text-surface-400">
            <li>• Role-based JWT guards on all /api/admin/* endpoints</li>
            <li>• Sliding-window rate limiting on auth & admin routes</li>
            <li>• Self-block and last-admin protection enforced</li>
            <li>• Audit logging for all moderation & category actions</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

