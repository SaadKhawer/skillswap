import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  User as UserIcon, Mail, Lock, Eye, EyeOff, AlertCircle,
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

interface AuthSplitCardProps {
  initialMode?: 'login' | 'register';
}

function SocialButtons({ mode }: { mode: 'login' | 'register' }) {
  const [notice, setNotice] = useState('');

  const socials = [
    {
      name: 'Google',
      svg: (
        <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="currentColor"
            d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
          />
        </svg>
      ),
    },
    {
      name: 'Facebook',
      svg: (
        <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="currentColor"
            d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5Z"
          />
        </svg>
      ),
    },
    {
      name: 'GitHub',
      svg: (
        <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="currentColor"
            d="M12 2A10 10 0 0 0 2 12c0 4.42 2.87 8.17 6.84 9.5.5.08.66-.23.66-.5v-1.69c-2.77.6-3.36-1.34-3.36-1.34-.46-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.87 1.52 2.34 1.07 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.92 0-1.11.38-2 1.03-2.71-.1-.25-.45-1.29.1-2.64 0 0 .84-.27 2.75 1.02.79-.22 1.65-.33 2.5-.33.85 0 1.71.11 2.5.33 1.91-1.29 2.75-1.02 2.75-1.02.55 1.35.2 2.39.1 2.64.65.71 1.03 1.6 1.03 2.71 0 3.82-2.34 4.66-4.57 4.91.36.31.69.92.69 1.85V21c0 .27.16.59.67.5C19.14 20.16 22 16.42 22 12A10 10 0 0 0 12 2Z"
          />
        </svg>
      ),
    },
    {
      name: 'LinkedIn',
      svg: (
        <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="currentColor"
            d="M6.94 5a2 2 0 1 1-4-.002 2 2 0 0 1 4 .002ZM7 8.48H3V21h4V8.48Zm6.32 0H9.34V21h3.94v-6.57c0-3.66 4.77-4 4.77 0V21H22v-7.93c0-6.17-7.06-5.94-8.72-2.91l.04-1.68Z"
          />
        </svg>
      ),
    },
  ];

  return (
    <div className="mt-5 text-center">
      <p className="text-xs text-[#6B7280]">
        or {mode === 'login' ? 'login' : 'register'} with social platforms
      </p>
      <div className="mt-3 flex items-center justify-center gap-3">
        {socials.map((s) => (
          <button
            key={s.name}
            type="button"
            aria-label={`${mode === 'login' ? 'Login' : 'Register'} with ${s.name}`}
            onClick={() => setNotice(`${s.name} OAuth is not configured yet — please use email & password.`)}
            className="flex h-10 w-10 items-center justify-center rounded-[10px] border border-surface-200 bg-white text-[#111827] transition-all hover:border-[#4F46E5] hover:text-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/30"
          >
            {s.svg}
          </button>
        ))}
      </div>
      {notice && <p className="mt-2 text-[11px] text-[#6B7280]">{notice}</p>}
    </div>
  );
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
    window.history.replaceState(null, '', toRegister ? '/register' : '/login');
  };

  // ── Login State ──
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPwd, setShowLoginPwd] = useState(false);
  const [loginError, setLoginError] = useState('');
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
      navigate('/app');
    } catch (err: any) {
      setLoginError(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setIsLoggingIn(false);
    }
  };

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
    'h-11 w-full rounded-[10px] border border-transparent bg-[#F3F4F6] pl-10 pr-4 text-sm text-[#111827] placeholder:text-[#6B7280] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/30 transition-all';

  const getValidationRingClass = (touched?: boolean, err?: string, val?: string) => {
    if (touched && err) return 'border-red-400 bg-red-50/40 focus:ring-red-400/30';
    if (touched && !err && val && val.trim().length > 0) {
      return 'border-emerald-400 focus:ring-emerald-400/30';
    }
    return '';
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-[#EEF0FF] to-[#D9DDFF] p-4 sm:p-6">
      <div className="mb-4 w-full max-w-[920px]">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B7280] hover:text-[#111827] transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to SkillSwap
        </Link>
      </div>

      {/* Main Split Card */}
      <div className="relative w-full max-w-[920px] overflow-hidden rounded-[24px] bg-white shadow-modal md:min-h-[560px]">
        {/* Mobile Top Banner */}
        <div className="flex flex-col items-center justify-center rounded-b-[32px] bg-[#4F46E5] px-6 py-7 text-center text-white md:hidden">
          <h2 className="text-2xl font-bold">
            {isRegister ? 'Welcome Back!' : 'Hello, Welcome!'}
          </h2>
          <p className="mt-1.5 text-xs text-primary-100">
            {isRegister ? 'Already have an account?' : "Don't have an account?"}
          </p>
          <button
            type="button"
            onClick={() => switchMode(!isRegister)}
            className="mt-4 rounded-[10px] border-2 border-white bg-transparent px-7 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/15 focus:outline-none focus:ring-2 focus:ring-white/50"
          >
            {isRegister ? 'Login' : 'Register'}
          </button>
        </div>

        {/* Forms Grid (Desktop: side-by-side; Mobile: active form only) */}
        <div className="grid md:min-h-[560px] md:grid-cols-2">
          {/* LEFT HALF: Register Form (visible when isRegister) */}
          <div
            className={cn(
              'flex flex-col justify-center px-6 py-8 sm:px-10 transition-opacity duration-500',
              isRegister
                ? 'opacity-100'
                : 'hidden md:flex md:pointer-events-none md:opacity-0',
            )}
          >
            <h1 className="text-center text-2xl font-bold text-[#111827]">Register</h1>

            {registerError && (
              <div className="mt-4 flex items-center gap-2 rounded-[10px] bg-red-50 px-3 py-2 text-xs text-red-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {registerError}
              </div>
            )}

            <form onSubmit={handleRegisterSubmit} className="mt-5 space-y-3" noValidate>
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
                <label htmlFor="reg-email" className="sr-only">Email</label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-[#6B7280]" />
                  <input
                    id="reg-email"
                    type="email"
                    placeholder="Email address"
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
                    placeholder="Strong password (8+ chars, A-Z, 0-9, !@#)"
                    autoComplete="new-password"
                    value={regForm.password}
                    onChange={(e) => updateReg('password', e.target.value)}
                    onBlur={() => handleRegBlur('password')}
                    className={cn(
                      inputBase,
                      'pr-10',
                      getValidationRingClass(regTouched.password, regFieldErrors.password, regForm.password),
                    )}
                  />
                  <button
                    type="button"
                    onClick={() => setShowRegPwd((v) => !v)}
                    aria-label={showRegPwd ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-3 text-[#6B7280] hover:text-[#111827] focus:outline-none"
                  >
                    {showRegPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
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
                className="h-11 w-full rounded-[10px] bg-[#4F46E5] text-sm font-semibold text-white transition-all hover:bg-[#4338CA] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/40 disabled:opacity-60"
              >
                {isRegistering ? 'Creating account...' : 'Register'}
              </button>
            </form>

            <SocialButtons mode="register" />
          </div>

          {/* RIGHT HALF: Login Form (visible when !isRegister) */}
          <div
            className={cn(
              'flex flex-col justify-center px-6 py-10 sm:px-10 transition-opacity duration-500',
              !isRegister
                ? 'opacity-100'
                : 'hidden md:flex md:pointer-events-none md:opacity-0',
            )}
          >
            <h1 className="text-center text-2xl font-bold text-[#111827]">Login</h1>

            {loginError && (
              <div className="mt-4 flex items-center gap-2 rounded-[10px] bg-red-50 px-3 py-2 text-xs text-red-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {loginError}
              </div>
            )}

            <form onSubmit={handleLoginSubmit} className="mt-6 space-y-4" noValidate>
              <div>
                <label htmlFor="login-email" className="sr-only">Email address</label>
                <div className="relative">
                  <UserIcon className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-[#6B7280]" />
                  <input
                    id="login-email"
                    type="email"
                    placeholder="Email address"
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
                <label htmlFor="login-password" className="sr-only">Password</label>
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
                      'pr-10',
                      getValidationRingClass(loginTouched.password, loginFieldErrors.password, loginPassword),
                    )}
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPwd((v) => !v)}
                    aria-label={showLoginPwd ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-3 text-[#6B7280] hover:text-[#111827] focus:outline-none"
                  >
                    {showLoginPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {loginFieldErrors.password && (
                  <p className="mt-1 text-[11px] text-red-600">{loginFieldErrors.password}</p>
                )}
              </div>

              <div className="text-center">
                <Link
                  to="/forgot-password"
                  className="text-xs font-medium text-[#6B7280] hover:text-[#4F46E5] transition-colors"
                >
                  Forgot Password?
                </Link>
              </div>

              <button
                type="submit"
                disabled={isLoggingIn}
                className="h-11 w-full rounded-[10px] bg-[#4F46E5] text-sm font-semibold text-white transition-all hover:bg-[#4338CA] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/40 disabled:opacity-60"
              >
                {isLoggingIn ? 'Signing in...' : 'Login'}
              </button>
            </form>

            <SocialButtons mode="login" />
          </div>
        </div>

        {/* Desktop Sliding Colored Overlay Panel */}
        <div
          className={cn(
            'hidden md:flex absolute inset-y-0 left-0 w-1/2 flex-col items-center justify-center bg-[#4F46E5] px-10 text-center text-white transition-all duration-[600ms] ease-in-out z-20',
            isRegister
              ? 'translate-x-full rounded-l-[140px] rounded-r-none'
              : 'translate-x-0 rounded-r-[140px] rounded-l-none',
          )}
        >
          <h2 className="text-3xl font-bold tracking-tight">
            {isRegister ? 'Welcome Back!' : 'Hello, Welcome!'}
          </h2>
          <p className="mt-2.5 text-sm text-primary-100">
            {isRegister ? 'Already have an account?' : "Don't have an account?"}
          </p>
          <button
            type="button"
            onClick={() => switchMode(!isRegister)}
            className="mt-6 rounded-[10px] border-2 border-white bg-transparent px-10 py-2.5 text-sm font-semibold text-white transition-all hover:bg-white/15 focus:outline-none focus:ring-2 focus:ring-white/50"
          >
            {isRegister ? 'Login' : 'Register'}
          </button>
        </div>
      </div>
    </div>
  );
}

