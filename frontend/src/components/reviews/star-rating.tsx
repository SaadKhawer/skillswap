import { Star } from 'lucide-react';
import { cn } from '@/lib/utils';

interface StarRatingProps {
  value: number;
  onChange?: (rating: number) => void;
  size?: 'sm' | 'md' | 'lg';
  readonly?: boolean;
}

const sizeMap = {
  sm: 'h-3.5 w-3.5',
  md: 'h-4 w-4',
  lg: 'h-6 w-6',
};

export function StarRating({
  value,
  onChange,
  size = 'md',
  readonly = false,
}: StarRatingProps) {
  return (
    <div className="inline-flex items-center gap-0.5" role="group" aria-label={`Rating: ${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= Math.round(value);
        if (readonly) {
          return (
            <Star
              key={star}
              className={cn(
                sizeMap[size],
                filled ? 'fill-amber-400 text-amber-400' : 'text-surface-300 dark:text-surface-600',
              )}
            />
          );
        }

        return (
          <button
            key={star}
            type="button"
            onClick={() => onChange?.(star)}
            aria-label={`Rate ${star} star${star === 1 ? '' : 's'}`}
            className="rounded p-0.5 transition-transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-primary-500"
          >
            <Star
              className={cn(
                sizeMap[size],
                star <= value
                  ? 'fill-amber-400 text-amber-400'
                  : 'text-surface-300 hover:text-amber-300 dark:text-surface-600',
              )}
            />
          </button>
        );
      })}
    </div>
  );
}

