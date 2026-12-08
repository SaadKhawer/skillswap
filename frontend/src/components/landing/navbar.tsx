import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowsLeftRight, ArrowRight } from '@phosphor-icons/react';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
  { id: 'problem', label: 'Why SkillSwap', href: '#problem' },
  { id: 'benefits', label: 'Benefits', href: '#benefits' },
  { id: 'how-it-works', label: 'How it works', href: '#how-it-works' },
  { id: 'faq', label: 'FAQ', href: '#faq' },
];

export function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeId, setActiveId] = useState<string>('problem');
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const sections = NAV_ITEMS.map((item) => document.getElementById(item.id)).filter(
      (el): el is HTMLElement => el !== null,
    );

    if (sections.length === 0 || typeof IntersectionObserver === 'undefined') return;

    const navObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id);
          }
        }
      },
      { rootMargin: '-35% 0px -55% 0px', threshold: 0 },
    );

    for (const section of sections) {
      navObserver.observe(section);
    }

    const sentinel = document.getElementById('top-sentinel');
    let topObserver: IntersectionObserver | null = null;
    if (sentinel) {
      topObserver = new IntersectionObserver(
        (entries) => {
          setScrolled(!entries[0]?.isIntersecting);
        },
        { threshold: 0 },
      );
      topObserver.observe(sentinel);
    }

    return () => {
      navObserver.disconnect();
      topObserver?.disconnect();
    };
  }, []);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [menuOpen]);

  return (
    <>
      <div id="top-sentinel" className="pointer-events-none absolute top-0 h-8 w-px" aria-hidden="true" />

      <div className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center px-4 pt-4">
        <header
          className={cn(
            'pointer-events-auto flex w-full max-w-4xl items-center justify-between gap-4 rounded-full border border-surface-200/80 bg-white/80 px-4 py-2 backdrop-blur-xl transition-[transform,opacity,background-color,border-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] md:w-auto dark:border-[#313131] dark:bg-[#181818]/80',
            scrolled && 'shadow-elevated bg-white/90 dark:bg-[#181818]/90',
          )}
        >
          {/* Brand */}
          <Link
            to="/"
            className="flex items-center gap-2 rounded-full px-1 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-2"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-600 text-white">
              <ArrowsLeftRight size={16} weight="bold" aria-hidden="true" />
            </span>
            <span className="title-3 font-semibold text-surface-900 dark:text-white">
              SkillSwap
            </span>
          </Link>

          {/* Desktop links */}
          <nav aria-label="Primary navigation" className="hidden items-center gap-1 md:flex">
            {NAV_ITEMS.map((item) => {
              const isActive = activeId === item.id;
              return (
                <a
                  key={item.id}
                  href={item.href}
                  aria-current={isActive ? 'location' : undefined}
                  className={cn(
                    'title-4 rounded-full px-3 py-2 transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600',
                    isActive
                      ? 'bg-primary-50 text-primary-700 dark:bg-[#272727] dark:text-white'
                      : 'text-surface-600 hover:bg-surface-100 hover:text-surface-900 dark:text-surface-300 dark:hover:bg-[#272727] dark:hover:text-white',
                  )}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          {/* Desktop actions */}
          <div className="hidden items-center gap-2 md:flex">
            <Link
              to="/login"
              className="title-4 rounded-full px-3 py-2 text-surface-700 transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-surface-100 hover:text-surface-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600 dark:text-surface-200 dark:hover:bg-[#272727]"
            >
              Log in
            </Link>
            <Link
              to="/register"
              className="button-sm inline-flex items-center gap-2 rounded-full bg-primary-600 px-3 py-2 text-white transition-[transform,background-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-primary-700 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-2"
            >
              Create free account
              <ArrowRight size={14} weight="bold" aria-hidden="true" />
            </Link>
          </div>

          {/* Mobile animated menu toggle */}
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation-panel"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="relative flex h-10 w-10 items-center justify-center rounded-full text-surface-800 transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-surface-100 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600 md:hidden dark:text-white dark:hover:bg-[#272727]"
          >
            <span className="sr-only">{menuOpen ? 'Close menu' : 'Open menu'}</span>
            <span
              className={cn(
                'absolute h-0.5 w-5 rounded-full bg-current transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none',
                menuOpen ? 'translate-y-0 rotate-45' : '-translate-y-1.5 rotate-0',
              )}
            />
            <span
              className={cn(
                'absolute h-0.5 w-5 rounded-full bg-current transition-opacity duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none',
                menuOpen ? 'opacity-0' : 'opacity-100',
              )}
            />
            <span
              className={cn(
                'absolute h-0.5 w-5 rounded-full bg-current transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none',
                menuOpen ? 'translate-y-0 -rotate-45' : 'translate-y-1.5 rotate-0',
              )}
            />
          </button>
        </header>
      </div>

      {/* Full height mobile drawer panel */}
      <div
        id="mobile-navigation-panel"
        aria-hidden={!menuOpen}
        className={cn(
          'fixed inset-0 z-40 flex flex-col justify-between bg-white/95 px-6 pt-24 pb-8 backdrop-blur-2xl transition-opacity duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] md:hidden dark:bg-[#000000]/95',
          menuOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0',
        )}
      >
        <nav aria-label="Mobile navigation" className="flex flex-col gap-3">
          {NAV_ITEMS.map((item, idx) => {
            const delayMs = Math.min(idx * 60, 360);
            const isActive = activeId === item.id;
            return (
              <a
                key={item.id}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                style={{ transitionDelay: menuOpen ? `${delayMs}ms` : '0ms' }}
                className={cn(
                  'heading-5 rounded-2xl border px-4 py-4 transition-[transform,opacity,background-color,border-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-opacity motion-reduce:transform-none',
                  menuOpen ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0',
                  isActive
                    ? 'border-primary-200 bg-primary-50 text-primary-700 dark:border-[#313131] dark:bg-[#1F1F1F] dark:text-white'
                    : 'border-surface-200 bg-white text-surface-900 dark:border-[#272727] dark:bg-[#181818] dark:text-white',
                )}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        <div
          style={{ transitionDelay: menuOpen ? '240ms' : '0ms' }}
          className={cn(
            'flex flex-col gap-3 transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-opacity motion-reduce:transform-none',
            menuOpen ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0',
          )}
        >
          <Link
            to="/login"
            onClick={() => setMenuOpen(false)}
            className="button-md flex w-full items-center justify-center rounded-xl border border-surface-200 bg-white px-3 py-3 text-surface-900 transition-colors duration-300 hover:bg-surface-50 active:scale-[0.98] dark:border-[#313131] dark:bg-[#181818] dark:text-white"
          >
            Log in
          </Link>
          <Link
            to="/register"
            onClick={() => setMenuOpen(false)}
            className="button-md flex w-full items-center justify-center gap-2 rounded-xl bg-primary-600 px-3 py-3 text-white transition-colors duration-300 hover:bg-primary-700 active:scale-[0.98]"
          >
            Create free account
            <ArrowRight size={16} weight="bold" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </>
  );
}
