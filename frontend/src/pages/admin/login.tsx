import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, AlertCircle, ShieldCheck, ArrowLeft } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/hooks/use-auth';
import { validateEmailValue, validateLoginPasswordValue } from '@/lib/validation';
import type { AuthResponse } from '@/types';

export default function AdminLoginPage() {
  const navigate = useNavigate();
  const { refreshUser } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const emailErr = validateEmailValue(email);
    const pwdErr = validateLoginPasswordValue(password);
    if (emailErr || pwdErr) {
      setFieldErrors({ email: emailErr, password: pwdErr });
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await api.post<AuthResponse>('/auth/login', {
        email: email.trim(),
        password,
      });

      if (res.user.role !== 'ADMIN') {
        setError('Access denied: Administrator privileges are required.');
        setIsSubmitting(false);
        return;
      }

      localStorage.setItem('skillswap_token', res.accessToken);
      localStorage.setItem('skillswap_refresh', res.refreshToken);
      await refreshUser();
      navigate('/admin');
    } catch (err: any) {
      setError(err.message || 'Invalid administrator credentials');
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClass =
    'h-11 w-full rounded-[10px] border-0 bg-[#F3F4F6] pl-10 pr-4 text-sm text-[#111827] placeholder:text-[#6B7280] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0E7C66]/30 transition-all';

  return (
    <div className="font-poppins flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-[#E4F3EF] to-[#C8E6DE] p-4 sm:p-6">
      <div className="mb-4 w-full max-w-[880px]">
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B7280] hover:text-[#111827]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Student Login
        </Link>
      </div>

      <div className="relative grid w-full max-w-[880px] overflow-hidden rounded-[24px] bg-white shadow-modal md:min-h-[500px] md:grid-cols-2">
        {/* Left Colored Curved Panel */}
        <div className="flex flex-col items-center justify-center bg-[#0E7C66] px-8 py-10 text-center text-white md:rounded-r-[140px]">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15">
            <ShieldCheck className="h-7 w-7 text-white" />
          </div>
          <h2 className="mt-5 text-2xl font-bold tracking-tight">SkillSwap Admin</h2>
          <p className="mt-2 max-w-xs text-xs leading-relaxed text-[#E4F3EF]">
            Authorized platform administrators only. Manage students, skill categories, reports, and live analytics.
          </p>
        </div>

        {/* Right Form Panel */}
        <div className="flex flex-col justify-center px-6 py-10 sm:px-10">
          <h1 className="text-center text-2xl font-bold text-[#111827]">Admin Sign In</h1>
          <p className="mt-1 text-center text-xs text-[#6B7280]">
            Enter your administrator credentials
          </p>

          {error && (
            <div className="mt-4 flex items-center gap-2 rounded-[10px] bg-red-50 px-3 py-2 text-xs text-red-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <div>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-[#6B7280]" />
                <input
                  type="email"
                  placeholder="Admin email address"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    const val = e.target.value;
                    setEmail(val);
                    setFieldErrors((p) => ({ ...p, email: val ? validateEmailValue(val) : '' }));
                  }}
                  onBlur={() => setFieldErrors((p) => ({ ...p, email: validateEmailValue(email) }))}
                  className={inputClass}
                />
              </div>
              {fieldErrors.email && (
                <p className="mt-1 text-[11px] text-red-600">{fieldErrors.email}</p>
              )}
            </div>

            <div>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-[#6B7280]" />
                <input
                  type={showPwd ? 'text' : 'password'}
                  placeholder="Password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    const val = e.target.value;
                    setPassword(val);
                    setFieldErrors((p) => ({ ...p, password: val ? validateLoginPasswordValue(val) : '' }));
                  }}
                  onBlur={() => setFieldErrors((p) => ({ ...p, password: validateLoginPasswordValue(password) }))}
                  className={`${inputClass} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((v) => !v)}
                  aria-label={showPwd ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-3 text-[#6B7280] hover:text-[#111827]"
                >
                  {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {fieldErrors.password && (
                <p className="mt-1 text-[11px] text-red-600">{fieldErrors.password}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="h-11 w-full rounded-[10px] bg-[#0E7C66] text-sm font-semibold text-white transition-colors hover:bg-[#0B6552] focus:outline-none focus:ring-2 focus:ring-[#0E7C66]/40 disabled:opacity-60"
            >
              {isSubmitting ? 'Signing in...' : 'Sign In to Admin'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

