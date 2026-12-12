import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  User as UserIcon, Mail, Lock, AlertCircle,
  GraduationCap, ArrowLeft, CheckCircle2,
} from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import { cn } from '@/lib/utils';
import {
  evaluatePasswordStrength,
  validateEmailValue,
  validateLoginPasswordValue,
  validateNameValue,
  validateSemesterValue,
} from '@/lib/validation';
import { PasswordStrengthMeter } from './password-strength-meter';
import { LiquidAuthPanel } from './liquid-auth-panel';

interface AuthSplitCardProps {
  initialMode?: 'login' | 'register';
}

export function AuthSplitCard({ initialMode = 'login' }: AuthSplitCardProps) {
  const navigate = useNavigate();
  const { login, register } = useAuth();

  const [isRegister, setIsRegister] = useState(initialMode === 'register');

  useEffect(() => {
    setIsRegister(initialMode === 'register');
  }, [initialMode]);

  const switchMode = (toRegister: boolean) => {
    setIsRegister(toRegister);
    setLoginError('');
    setRegisterError('');
    setGoogleNotice('');
    window.history.replaceState(null, '', toRegister ? '/register' : '/login');
  };

  // ── Login State ──
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showLoginPwd, setShowLoginPwd] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [googleNotice, setGoogleNotice] = useState('');
  const [loginFieldErrors, setLoginFieldErrors] = useState<Record<string, string>>({});
  const [loginTouched, setLoginTouched] = useState<{ email?: boolean; password?: boolean }>({});
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const validateLoginField = (field: 'email' | 'password', value: string) =>
    field === 'email' ? validateEmailValue(value) : validateLoginPasswordValue(value);

  const handleLoginChange = (field: 'email' | 'password', value: string) => {
    if (field === 'email') setLoginEmail(value);
    else setLoginPassword(value);

    setLoginError('');
    if (value.length > 0 || loginTouched[field]) {
      setLoginTouched((prev) => ({ ...prev, [field]: true }));
      setLoginFieldErrors((prev) => ({
        ...prev,
        [field]: validateLoginField(field, value),
      }));
    }
  };

  const handleLoginBlur = (field: 'email' | 'password') => {
    const value = field === 'email' ? loginEmail : loginPassword;
    setLoginTouched((prev) => ({ ...prev, [field]: true }));
    setLoginFieldErrors((prev) => ({
      ...prev,
      [field]: validateLoginField(field, value),
    }));
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoginTouched({ email: true, password: true });
    const errs: Record<string, string> = {};
    const emailErr = validateEmailValue(loginEmail);
    const pwdErr = validateLoginPasswordValue(loginPassword);
    if (emailErr) errs.email = emailErr;
    if (pwdErr) errs.password = pwdErr;
    setLoginFieldErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setIsLoggingIn(true);
    try {
      await login(loginEmail.trim(), loginPassword);
      if (rememberMe) {
        localStorage.setItem('skillswap_remember_email', loginEmail.trim());
      } else {
        localStorage.removeItem('skillswap_remember_email');
      }
      navigate('/app');
    } catch (err: any) {
      setLoginError(err.message || 'Sign in failed. Please check your credentials.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  useEffect(() => {
    const saved = localStorage.getItem('skillswap_remember_email');
    if (saved) setLoginEmail(saved);
  }, []);

  // ── Register State ──
  const [regForm, setRegForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    university: '',
    department: '',
    semester: '',
  });
  const [showRegPwd, setShowRegPwd] = useState(false);
  const [registerError, setRegisterError] = useState('');
  const [regFieldErrors, setRegFieldErrors] = useState<Record<string, string>>({});
  const [regTouched, setRegTouched] = useState<Record<string, boolean>>({});
  const [isRegistering, setIsRegistering] = useState(false);

  const validateRegisterField = (field: string, value: string): string => {
    switch (field) {
      case 'firstName':
        return validateNameValue(value, 'First name');
      case 'lastName':
        return validateNameValue(value, 'Last name');
      case 'email':
        return validateEmailValue(value);
      case 'password': {
        const evalResult = evaluatePasswordStrength(value);
        if (!value) return 'Password is required';
        return evalResult.isStrong ? '' : evalResult.missingWarning;
      }
      case 'semester':
        return validateSemesterValue(value);
      default:
        return '';
    }
  };

  const updateReg = (field: string, value: string) => {
    setRegForm((prev) => ({ ...prev, [field]: value }));
    setRegisterError('');
    if (value.length > 0 || regTouched[field]) {
      setRegTouched((prev) => ({ ...prev, [field]: true }));
      setRegFieldErrors((prev) => ({
        ...prev,
        [field]: validateRegisterField(field, value),
      }));
    }
  };

  const handleRegBlur = (field: string) => {
    const value = regForm[field as keyof typeof regForm] ?? '';
    setRegTouched((prev) => ({ ...prev, [field]: true }));
    setRegFieldErrors((prev) => ({
      ...prev,
      [field]: validateRegisterField(field, value),
    }));
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegisterError('');
    setRegTouched({
      firstName: true,
      lastName: true,
      email: true,
      password: true,
      semester: true,
    });
    const errs: Record<string, string> = {};
    (['firstName', 'lastName', 'email', 'password', 'semester'] as const).forEach((field) => {
      const err = validateRegisterField(field, regForm[field]);
      if (err) errs[field] = err;
    });
    setRegFieldErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setIsRegistering(true);
    try {
      await register({
        firstName: regForm.firstName.trim(),
        lastName: regForm.lastName.trim(),
        email: regForm.email.trim(),
        password: regForm.password,
        university: regForm.university.trim() || undefined,
        department: regForm.department.trim() || undefined,
        semester: regForm.semester ? parseInt(regForm.semester, 10) : undefined,
      });
      navigate('/app');
    } catch (err: any) {
      setRegisterError(err.message || 'Registration failed. Please try again.');
    } finally {
      setIsRegistering(false);
    }
  };

  const inputBase =
    'h-11 w-full rounded-[10px] border border-surface-200 bg-[#F8FAFC] pl-10 pr-4 text-sm text-[#0F1B3D] placeholder:text-[#6B7280] focus:border-[#FF3D8B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FF3D8B]/20 transition-all';

  const getValidationRingClass = (touched?: boolean, err?: string, val?: string) => {
    if (touched && err) return 'border-red-400 bg-red-50/40 focus:border-red-500 focus:ring-red-400/25';
    if (touched && !err && val && val.trim().length > 0) {
      return 'border-emerald-400 focus:border-emerald-500 focus:ring-emerald-400/25';
    }
    return '';
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F3F5FA] p-4 sm:p-6">
      <div className="mb-4 w-full max-w-[960px]">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B7280] transition-colors hover:text-[#0F1B3D]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to SkillSwap
        </Link>
      </div>

      {/* Main Single Split Card */}
      <div className="relative w-full max-w-[960px] overflow-hidden rounded-[24px] bg-white shadow-modal md:min-h-[600px]">
        {/* Animated Navy Liquid Panel (Desktop: slides + morphs; Mobile: stacked header) */}
        <LiquidAuthPanel
          isRegister={isRegister}
          onToggleMode={() => switchMode(!isRegister)}
        />

        {/* Forms Grid: Left = Sign in (!isRegister) | Right = Create account (isRegister) */}
        <div className="grid md:min-h-[600px] md:grid-cols-2">
          {/* LEFT HALF: Sign In Form */}
          <div
            className={cn(
              'liquid-form-fade flex flex-col justify-center px-6 py-8 sm:px-10 md:py-10 md:pr-14 transition-[opacity,transform] duration-500 ease-in-out',
              !isRegister
                ? 'translate-y-0 opacity-100 pointer-events-auto'
                : 'hidden md:flex md:translate-y-3 md:opacity-0 md:pointer-events-none',
            )}
          >
            <h1 className="text-2xl font-bold tracking-tight text-[#0F1B3D]">Sign in</h1>
            <p className="mt-1 text-xs text-[#6B7280]">
              Enter your account credentials to continue
            </p>

            {loginError && (
              <div className="mt-4 flex items-center gap-2 rounded-[10px] bg-red-50 px-3 py-2 text-xs text-red-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {loginError}
              </div>
            )}

            <form onSubmit={handleLoginSubmit} className="mt-5 space-y-4" noValidate>
              <div>
                <label htmlFor="login-email" className="mb-1 block text-xs font-medium text-[#0F1B3D]">
                  Work email
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-[#6B7280]" />
                  <input
                    id="login-email"
                    type="email"
                    placeholder="Work email"
                    autoComplete="email"
                    value={loginEmail}
                    onChange={(e) => handleLoginChange('email', e.target.value)}
                    onBlur={() => handleLoginBlur('email')}
                    className={cn(
                      inputBase,
                      'pr-9',
                      getValidationRingClass(loginTouched.email, loginFieldErrors.email, loginEmail),
                    )}
                  />
                  {loginTouched.email && !loginFieldErrors.email && loginEmail.trim() && (
                    <CheckCircle2 className="pointer-events-none absolute right-3 top-3.5 h-4 w-4 text-emerald-600" />
                  )}
                </div>
                {loginFieldErrors.email && (
                  <p className="mt-1 text-[11px] text-red-600">{loginFieldErrors.email}</p>
                )}
              </div>

              <div>
                <label htmlFor="login-password" className="mb-1 block text-xs font-medium text-[#0F1B3D]">
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-[#6B7280]" />
                  <input
                    id="login-password"
                    type={showLoginPwd ? 'text' : 'password'}
                    placeholder="Password"
                    autoComplete="current-password"
                    value={loginPassword}
                    onChange={(e) => handleLoginChange('password', e.target.value)}
                    onBlur={() => handleLoginBlur('password')}
                    className={cn(
                      inputBase,
                      'pr-14',
                      getValidationRingClass(loginTouched.password, loginFieldErrors.password, loginPassword),
                    )}
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPwd((v) => !v)}
                    className="absolute right-3 top-3 text-xs font-semibold text-[#FF3D8B] hover:text-[#E02975] focus:outline-none"
                  >
                    {showLoginPwd ? 'Hide' : 'Show'}
                  </button>
                </div>
                {loginFieldErrors.password && (
                  <p className="mt-1 text-[11px] text-red-600">{loginFieldErrors.password}</p>
                )}
              </div>

              <div className="flex items-center justify-between gap-2 text-xs">
                <label className="inline-flex cursor-pointer items-center gap-2 text-[#475569]">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 rounded border-surface-300 text-[#FF3D8B] focus:ring-[#FF3D8B]/40"
                  />
                  <span>Remember me</span>
                </label>
                <Link
                  to="/forgot-password"
                  className="font-medium text-[#0F1B3D] transition-colors hover:text-[#FF3D8B]"
                >
                  Forgot password?
                </Link>
              </div>

              <button
                type="submit"
                disabled={isLoggingIn}
                className="h-11 w-full rounded-[10px] bg-[#FF3D8B] text-sm font-semibold text-white shadow-soft transition-all hover:bg-[#E62E7A] active:scale-[0.99] focus:outline-none focus:ring-2 focus:ring-[#FF3D8B]/40 disabled:opacity-60"
              >
                {isLoggingIn ? 'Signing in...' : 'Sign in'}
              </button>
            </form>

            {/* Divider "or" + Outlined Google button */}
            <div className="my-4 flex items-center gap-3">
              <div className="h-px flex-1 bg-surface-200" />
              <span className="text-xs font-medium text-[#6B7280]">or</span>
              <div className="h-px flex-1 bg-surface-200" />
            </div>

            <button
              type="button"
              onClick={() =>
                setGoogleNotice('Google OAuth is not configured yet — please sign in with your email & password.')
              }
              className="flex h-11 w-full items-center justify-center gap-2.5 rounded-[10px] border border-surface-300 bg-white text-sm font-medium text-[#0F1B3D] transition-colors hover:border-[#0F1B3D] hover:bg-surface-50 focus:outline-none focus:ring-2 focus:ring-[#0F1B3D]/20"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09Z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53Z"
                />
              </svg>
              Sign up with Google
            </button>
            {googleNotice && (
              <p className="mt-2 text-center text-[11px] text-[#6B7280]">{googleNotice}</p>
            )}
          </div>

          {/* RIGHT HALF: Create Account Form */}
          <div
            className={cn(
              'liquid-form-fade flex flex-col justify-center px-6 py-8 sm:px-10 md:py-9 md:pl-14 transition-[opacity,transform] duration-500 ease-in-out',
              isRegister
                ? 'translate-y-0 opacity-100 pointer-events-auto'
                : 'hidden md:flex md:-translate-y-3 md:opacity-0 md:pointer-events-none',
            )}
          >
            <h1 className="text-2xl font-bold tracking-tight text-[#0F1B3D]">Create account</h1>
            <p className="mt-1 text-xs text-[#6B7280]">
              Join SkillSwap to teach what you know and learn from peers
            </p>

            {registerError && (
              <div className="mt-4 flex items-center gap-2 rounded-[10px] bg-red-50 px-3 py-2 text-xs text-red-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {registerError}
              </div>
            )}

            <form onSubmit={handleRegisterSubmit} className="mt-4 space-y-3" noValidate>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div>
                  <label htmlFor="reg-first" className="sr-only">First name</label>
                  <div className="relative">
                    <UserIcon className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-[#6B7280]" />
                    <input
                      id="reg-first"
                      type="text"
                      placeholder="First name"
                      value={regForm.firstName}
                      onChange={(e) => updateReg('firstName', e.target.value)}
                      onBlur={() => handleRegBlur('firstName')}
                      className={cn(
                        inputBase,
                        getValidationRingClass(regTouched.firstName, regFieldErrors.firstName, regForm.firstName),
                      )}
                    />
                  </div>
                  {regFieldErrors.firstName && (
                    <p className="mt-1 text-[11px] text-red-600">{regFieldErrors.firstName}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="reg-last" className="sr-only">Last name</label>
                  <div className="relative">
                    <UserIcon className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-[#6B7280]" />
                    <input
                      id="reg-last"
                      type="text"
                      placeholder="Last name"
                      value={regForm.lastName}
                      onChange={(e) => updateReg('lastName', e.target.value)}
                      onBlur={() => handleRegBlur('lastName')}
                      className={cn(
                        inputBase,
                        getValidationRingClass(regTouched.lastName, regFieldErrors.lastName, regForm.lastName),
                      )}
                    />
                  </div>
                  {regFieldErrors.lastName && (
                    <p className="mt-1 text-[11px] text-red-600">{regFieldErrors.lastName}</p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="reg-email" className="sr-only">Work email</label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-[#6B7280]" />
                  <input
                    id="reg-email"
                    type="email"
                    placeholder="Work email"
                    autoComplete="email"
                    value={regForm.email}
                    onChange={(e) => updateReg('email', e.target.value)}
                    onBlur={() => handleRegBlur('email')}
                    className={cn(
                      inputBase,
                      'pr-9',
                      getValidationRingClass(regTouched.email, regFieldErrors.email, regForm.email),
                    )}
                  />
                  {regTouched.email && !regFieldErrors.email && regForm.email.trim() && (
                    <CheckCircle2 className="pointer-events-none absolute right-3 top-3.5 h-4 w-4 text-emerald-600" />
                  )}
                </div>
                {regFieldErrors.email && (
                  <p className="mt-1 text-[11px] text-red-600">{regFieldErrors.email}</p>
                )}
              </div>

              <div>
                <label htmlFor="reg-password" className="sr-only">Password</label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-[#6B7280]" />
                  <input
                    id="reg-password"
                    type={showRegPwd ? 'text' : 'password'}
                    placeholder="Password (8+ chars, A-Z, 0-9, !@#)"
                    autoComplete="new-password"
                    value={regForm.password}
                    onChange={(e) => updateReg('password', e.target.value)}
                    onBlur={() => handleRegBlur('password')}
                    className={cn(
                      inputBase,
                      'pr-14',
                      getValidationRingClass(regTouched.password, regFieldErrors.password, regForm.password),
                    )}
                  />
                  <button
                    type="button"
                    onClick={() => setShowRegPwd((v) => !v)}
                    className="absolute right-3 top-3 text-xs font-semibold text-[#FF3D8B] hover:text-[#E02975] focus:outline-none"
                  >
                    {showRegPwd ? 'Hide' : 'Show'}
                  </button>
                </div>
                {!regForm.password && regFieldErrors.password && (
                  <p className="mt-1 text-[11px] text-red-600">{regFieldErrors.password}</p>
                )}
                {(regTouched.password || regForm.password.length > 0) && (
                  <PasswordStrengthMeter
                    password={regForm.password}
                    alwaysShowChecklist={Boolean(regTouched.password)}
                  />
                )}
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <div>
                  <label htmlFor="reg-uni" className="sr-only">University</label>
                  <div className="relative">
                    <GraduationCap className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#6B7280]" />
                    <input
                      id="reg-uni"
                      type="text"
                      placeholder="University"
                      value={regForm.university}
                      onChange={(e) => updateReg('university', e.target.value)}
                      className={cn(inputBase, 'h-10 text-xs')}
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="reg-dept" className="sr-only">Department</label>
                  <input
                    id="reg-dept"
                    type="text"
                    placeholder="Department"
                    value={regForm.department}
                    onChange={(e) => updateReg('department', e.target.value)}
                    className={cn(inputBase, 'h-10 pl-3 text-xs')}
                  />
                </div>
                <div>
                  <label htmlFor="reg-sem" className="sr-only">Semester</label>
                  <input
                    id="reg-sem"
                    type="number"
                    min={1}
                    max={12}
                    placeholder="Sem"
                    value={regForm.semester}
                    onChange={(e) => updateReg('semester', e.target.value)}
                    onBlur={() => handleRegBlur('semester')}
                    className={cn(
                      inputBase,
                      'h-10 pl-3 text-xs',
                      getValidationRingClass(regTouched.semester, regFieldErrors.semester, regForm.semester),
                    )}
                  />
                </div>
              </div>
              {regFieldErrors.semester && (
                <p className="text-[11px] text-red-600">{regFieldErrors.semester}</p>
              )}

              <button
                type="submit"
                disabled={isRegistering}
                className="h-11 w-full rounded-[10px] bg-[#FF3D8B] text-sm font-semibold text-white shadow-soft transition-all hover:bg-[#E62E7A] active:scale-[0.99] focus:outline-none focus:ring-2 focus:ring-[#FF3D8B]/40 disabled:opacity-60"
              >
                {isRegistering ? 'Creating account...' : 'Create account'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
