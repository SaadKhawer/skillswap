import { CheckCircle2, Circle, ShieldAlert, ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';
import { evaluatePasswordStrength } from '@/lib/validation';

interface PasswordStrengthMeterProps {
  password: string;
  alwaysShowChecklist?: boolean;
}

const BAR_COLORS: Record<string, string> = {
  empty: 'bg-surface-200',
  weak: 'bg-red-500',
  fair: 'bg-amber-500',
  good: 'bg-primary-500',
  strong: 'bg-emerald-500',
};

const LABEL_COLORS: Record<string, string> = {
  weak: 'text-red-600',
  fair: 'text-amber-600',
  good: 'text-primary-600',
  strong: 'text-emerald-600',
};

export function PasswordStrengthMeter({
  password,
  alwaysShowChecklist = false,
}: PasswordStrengthMeterProps) {
  const evaluation = evaluatePasswordStrength(password);

  if (!password && !alwaysShowChecklist) {
    return null;
  }

  return (
    <div className="mt-2 rounded-xl border border-surface-200 bg-surface-50/90 p-3 text-xs">
      {/* Strength Bars + Status */}
      <div className="flex items-center justify-between gap-2">
        <span
          className={cn(
            'inline-flex items-center gap-1.5 font-semibold',
            evaluation.strength === 'empty'
              ? 'text-surface-500'
              : LABEL_COLORS[evaluation.strength],
          )}
        >
          {evaluation.isStrong ? (
            <ShieldCheck className="h-3.5 w-3.5" />
          ) : (
            <ShieldAlert className="h-3.5 w-3.5" />
          )}
          {evaluation.strength === 'empty'
            ? 'Password requirements'
            : evaluation.label}
        </span>
        {password && (
          <span className="text-[11px] font-medium text-surface-500">
            {evaluation.score}/5 rules
          </span>
        )}
      </div>

      {/* 5-segment progress meter */}
      <div className="mt-2 grid grid-cols-5 gap-1">
        {[1, 2, 3, 4, 5].map((step) => (
          <div
            key={step}
            className={cn(
              'h-1.5 rounded-full transition-colors duration-200',
              evaluation.score >= step
                ? BAR_COLORS[evaluation.strength]
                : 'bg-surface-200',
            )}
          />
        ))}
      </div>

      {/* Explicit warning when weak/incomplete */}
      {password && !evaluation.isStrong && (
        <p className="mt-2 text-[11px] font-medium text-red-600">
          {evaluation.missingWarning}
        </p>
      )}

      {/* Checklist */}
      <ul className="mt-2 grid grid-cols-1 gap-1 sm:grid-cols-2">
        {evaluation.checks.map((rule) => (
          <li
            key={rule.key}
            className={cn(
              'flex items-center gap-1.5 text-[11px] transition-colors',
              rule.met ? 'font-medium text-emerald-700' : 'text-surface-500',
            )}
          >
            {rule.met ? (
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
            ) : (
              <Circle className="h-3.5 w-3.5 shrink-0 text-surface-400" />
            )}
            <span>{rule.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
