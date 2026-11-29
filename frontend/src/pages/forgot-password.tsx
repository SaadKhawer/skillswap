import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Repeat2, ArrowLeft, Mail, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Button, Input } from '@/components/ui';
import { api } from '@/lib/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Please enter a valid email address');
      return;
    }

    setIsSubmitting(true);
    try {
      await api.post('/auth/forgot-password', { email });
      setSuccess(true);
    } catch (err: any) {
      setError(err.message || 'Something went wrong. Please try again.');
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
            <h1 className="text-xl font-semibold text-surface-900">Check your email</h1>
            <p className="mt-2 text-sm text-surface-500 leading-relaxed">
              If an account with <span className="font-medium text-surface-700">{email}</span> exists,
              we've sent a password reset link. Check your inbox and follow the instructions.
            </p>
            <Link to="/login">
              <Button className="mt-6 w-full" variant="outline">Back to login</Button>
            </Link>
          </div>
        ) : (
          <div>
            <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-primary-50">
              <Mail className="h-5 w-5 text-primary-600" />
            </div>
            <h1 className="text-xl font-semibold text-surface-900">Forgot your password?</h1>
            <p className="mt-2 text-sm text-surface-500">
              Enter your email and we'll send you a link to reset your password.
            </p>

            {error && (
              <div className="mt-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {error}
              </div>
            )}

            <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
              <Input label="Email address" type="email" placeholder="you@university.edu"
                value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
              <Button className="w-full" size="lg" disabled={isSubmitting}>
                {isSubmitting ? 'Sending...' : 'Send reset link'}
              </Button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}

