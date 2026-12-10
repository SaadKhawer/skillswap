export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface PasswordRuleCheck {
  key: 'length' | 'upper' | 'lower' | 'number' | 'special';
  label: string;
  shortLabel: string;
  met: boolean;
}

export interface PasswordEvaluation {
  checks: PasswordRuleCheck[];
  score: number;
  strength: 'empty' | 'weak' | 'fair' | 'good' | 'strong';
  label: string;
  isStrong: boolean;
  missingWarning: string;
}

export function validateEmailValue(email: string): string {
  const trimmed = email.trim();
  if (!trimmed) return 'Email address is required';
  if (!EMAIL_REGEX.test(trimmed)) return 'Enter a valid email address (e.g. name@university.edu)';
  return '';
}

export function validateLoginPasswordValue(password: string): string {
  if (!password) return 'Password is required';
  if (password.length < 8) return 'Password must be at least 8 characters';
  return '';
}

export function validateNameValue(value: string, label: string): string {
  const trimmed = value.trim();
  if (!trimmed) return `${label} is required`;
  if (trimmed.length < 2) return `${label} must be at least 2 characters`;
  if (trimmed.length > 50) return `${label} must be 50 characters or fewer`;
  return '';
}

export function validateSemesterValue(value: string): string {
  if (!value.trim()) return '';
  const num = Number(value);
  if (!Number.isInteger(num) || num < 1 || num > 12) {
    return 'Semester must be between 1 and 12';
  }
  return '';
}

export function evaluatePasswordStrength(password: string): PasswordEvaluation {
  const checks: PasswordRuleCheck[] = [
    {
      key: 'length',
      label: 'At least 8 characters',
      shortLabel: '8+ characters',
      met: password.length >= 8,
    },
    {
      key: 'upper',
      label: 'One uppercase letter (A–Z)',
      shortLabel: 'Uppercase (A–Z)',
      met: /[A-Z]/.test(password),
    },
    {
      key: 'lower',
      label: 'One lowercase letter (a–z)',
      shortLabel: 'Lowercase (a–z)',
      met: /[a-z]/.test(password),
    },
    {
      key: 'number',
      label: 'One number (0–9)',
      shortLabel: 'Number (0–9)',
      met: /\d/.test(password),
    },
    {
      key: 'special',
      label: 'One special character (!@#$%^&*)',
      shortLabel: 'Special char (!@#...)',
      met: /[^A-Za-z0-9]/.test(password),
    },
  ];

  const score = checks.filter((c) => c.met).length;
  const unmet = checks.filter((c) => !c.met).map((c) => c.shortLabel);

  if (!password) {
    return {
      checks,
      score: 0,
      strength: 'empty',
      label: '',
      isStrong: false,
      missingWarning: 'Password is required',
    };
  }

  let strength: PasswordEvaluation['strength'] = 'weak';
  let label = 'Weak password';
  if (score === 5) {
    strength = 'strong';
    label = 'Strong password';
  } else if (score === 4) {
    strength = 'good';
    label = 'Almost strong';
  } else if (score === 3) {
    strength = 'fair';
    label = 'Fair password';
  }

  const missingWarning =
    unmet.length > 0
      ? `Weak password — missing: ${unmet.join(', ')}`
      : '';

  return {
    checks,
    score,
    strength,
    label,
    isStrong: score === 5,
    missingWarning,
  };
}
