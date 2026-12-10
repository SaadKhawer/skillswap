import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Repeat2, ArrowLeft, AlertCircle, CheckCircle2, KeyRound } from 'lucide-react';
import { Button, Input } from '@/components/ui';
import { PasswordStrengthMeter } from '@/components/auth/password-strength-meter';
import { api } from '@/lib/api';
import { evaluatePasswordStrength } from '@/lib/validation';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const strength = evaluatePasswordStrength(newPassword);
    if (!strength.isStrong) {
      setError(strength.missingWarning || 'Please choose a stronger password.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (!token) {
      setError('Invalid reset link. Please request a new one.');
      return;
    }

    setIsSubmitting(true);
    try {
      await api.post('/auth/reset-password', { token, newPassword });
      setSuccess(true);
    } catch (err: any) {
      setError(err.message || 'Failed to reset password. The link may have expired.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <Link to="/login" className="inline-flex items-center gap-1.5 text-sm text-surface-500 hover:text-surface-700 mb-8">
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to login
        </Link>

        <div className="flex items-center gap-2 mb-6">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-600">
            <Repeat2 className="h-4 w-4 text-white" />
          </div>
          <span className="text-lg font-semibold text-surface-900">SkillSwap</span>
        </div>

        {success ? (
          <div>
            <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50">
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            </div>
            <h1 className="text-xl font-semibold text-surface-900">Password reset successful</h1>
            <p className="mt-2 text-sm text-surface-500">
              Your password has been updated. You can now sign in with your new password.
            </p>
            <Link to="/login">
              <Button className="mt-6 w-full">Sign in</Button>
            </Link>
          </div>
        ) : (
          <div>
            <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-primary-50">
              <KeyRound className="h-5 w-5 text-primary-600" />
            </div>
            <h1 className="text-xl font-semibold text-surface-900">Set a new password</h1>
            <p className="mt-2 text-sm text-surface-500">
              Enter your new password below.
            </p>

            {error && (
              <div className="mt-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {error}
              </div>
            )}

            <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
              <div>
                <Input label="New password" type="password" placeholder="••••••••"
                  value={newPassword} onChange={(e) => setNewPassword(e.target.value)}
                  autoComplete="new-password" />
                <PasswordStrengthMeter password={newPassword} />
              </div>
              <Input label="Confirm password" type="password" placeholder="••••••••"
                value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)}
                error={confirmPassword && newPassword !== confirmPassword ? 'Passwords do not match' : undefined}
                autoComplete="new-password" />
              <Button className="w-full" size="lg" disabled={isSubmitting}>
                {isSubmitting ? 'Resetting...' : 'Reset password'}
              </Button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}

