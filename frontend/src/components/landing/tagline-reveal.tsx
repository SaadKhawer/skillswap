import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

const LINES = [
  'Share the skill you mastered last semester.',
  'Pick up the skill you need before finals.',
];

const ALL_WORDS = LINES.flatMap((line) => line.split(' '));

export function TaglineRevealSection() {
  const containerRef = useRef<HTMLElement | null>(null);
  const [revealedCount, setRevealedCount] = useState<number>(() => {
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return ALL_WORDS.length;
    }
    return 0;
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setRevealedCount(ALL_WORDS.length);
      return;
    }

    let rafId = 0;

    const updateProgress = () => {
      rafId = 0;
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;

      const start = vh * 0.85;
      const end = vh * 0.28;
      const raw = (start - rect.top) / (start - end);
      const clamped = Math.max(0, Math.min(1, raw));
      const nextCount = Math.round(clamped * ALL_WORDS.length);
      setRevealedCount((prev) => (prev === nextCount ? prev : nextCount));
    };

    const scheduleUpdate = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(updateProgress);
    };

    updateProgress();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });

    return () => {
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  let runningIndex = 0;

  return (
    <section
      ref={containerRef}
      aria-label="Core value statement"
      className="bg-primary-600 py-24 text-white dark:bg-[#131209]"
    >
      <div className="container-narrow">
        <div className="mx-auto max-w-[680px]">
          <p className="heading-2 leading-tight text-white">
            {LINES.map((line, lineIndex) => {
              const words = line.split(' ');
              return (
                <span key={lineIndex} className="block">
                  {words.map((word) => {
                    const idx = runningIndex++;
                    const active = idx < revealedCount;
                    return (
                      <span
                        key={idx}
                        className={cn(
                          'inline-block transition-opacity duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none',
                          active ? 'opacity-100' : 'opacity-30',
                        )}
                      >
                        {word}
                        {'\u00A0'}
                      </span>
                    );
                  })}
                </span>
              );
            })}
          </p>
        </div>
      </div>
    </section>
  );
}
