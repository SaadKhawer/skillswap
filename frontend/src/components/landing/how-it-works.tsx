import { CalendarCheck, MagnifyingGlass, UserPlus } from '@phosphor-icons/react';
import { cn } from '@/lib/utils';
import { RevealSection } from './reveal';

const steps = [
  {
    icon: UserPlus,
    number: '01',
    title: 'List what you teach and want',
    description:
      'Add the subjects you are confident teaching alongside the skills you want to pick up this semester.',
    cardStyle: 'border-primary-200 bg-primary-50',
    iconStyle: 'bg-primary-600 text-white',
    badgeStyle: 'border-primary-200 bg-white text-primary-700',
  },
  {
    icon: MagnifyingGlass,
    number: '02',
    title: 'Pick a compatible peer match',
    description:
      'Review students whose skills align with your goals, check availability, and send an exchange request.',
    cardStyle: 'border-lavender-200 bg-lavender-50',
    iconStyle: 'bg-lavender-600 text-white',
    badgeStyle: 'border-lavender-200 bg-white text-lavender-700',
  },
  {
    icon: CalendarCheck,
    number: '03',
    title: 'Meet on video or campus',
    description:
      'Schedule a session with automatic Jitsi video links, email updates, and completed session reviews.',
    cardStyle: 'border-emerald-200 bg-emerald-50',
    iconStyle: 'bg-emerald-600 text-white',
    badgeStyle: 'border-emerald-200 bg-white text-emerald-700',
  },
];

export function HowItWorks() {
  return (
    <RevealSection id="how-it-works" className="bg-white py-20 sm:py-24 dark:bg-[#000000]">
      <div className="container-narrow">
        <div className="max-w-[680px]">
          <p className="caption-3 uppercase tracking-wider text-primary-600 dark:text-primary-400">
            How it works
          </p>
          <h2 className="heading-2 mt-2 text-surface-900 dark:text-white">
            Three steps from signup to your first session
          </h2>
          <p className="body-3 mt-4 text-surface-600 dark:text-surface-300">
            Set up your profile once, connect with matched peers, and start learning without invoices.
          </p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <article
                key={step.number}
                className={cn(
                  'rounded-2xl border p-6 transition-[transform,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 dark:border-[#272727] dark:bg-[#181818] dark:hover:border-[#313131]',
                  step.cardStyle,
                )}
              >
                <div className="flex items-center justify-between">
                  <span className={cn('flex h-10 w-10 items-center justify-center rounded-lg', step.iconStyle)}>
                    <Icon size={20} weight="duotone" aria-hidden="true" />
                  </span>
                  <span
                    className={cn(
                      'caption-3 rounded-full border px-3 py-1 dark:border-[#313131] dark:bg-[#272727] dark:text-surface-200',
                      step.badgeStyle,
                    )}
                  >
                    Step {step.number}
                  </span>
                </div>

                <h3 className="title-2 mt-6 text-surface-900 dark:text-white">{step.title}</h3>
                <p className="body-6 mt-2 text-surface-700 dark:text-surface-300">
                  {step.description}
                </p>
              </article>
            );
          })}
        </div>
      </div>
    </RevealSection>
  );
}
