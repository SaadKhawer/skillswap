import { ChatCircleDots, CheckCircle, Compass, ShieldCheck } from '@phosphor-icons/react';
import { cn } from '@/lib/utils';
import { RevealSection } from './reveal';

const proofs = [
  {
    icon: Compass,
    title: 'Reciprocal matching engine',
    description:
      'Every recommendation breaks down mutual skill alignment, proficiency level, campus proximity, and availability.',
    iconStyle: 'bg-primary-600 text-white',
  },
  {
    icon: ChatCircleDots,
    title: 'Direct student messaging',
    description:
      'Coordinate topics, syllabus notes, and timings in live WebSocket chat before locking in a session slot.',
    iconStyle: 'bg-sky-600 text-white',
  },
  {
    icon: CheckCircle,
    title: 'Session backed reviews',
    description:
      'Ratings and comments unlock only after both participants complete an accepted session on the platform.',
    iconStyle: 'bg-emerald-600 text-white',
  },
  {
    icon: ShieldCheck,
    title: 'Active moderation safeguards',
    description:
      'Students can report profiles, messages, or reviews at any time, backed by moderator review and audit logs.',
    iconStyle: 'bg-lavender-600 text-white',
  },
];

export function ProofSection() {
  return (
    <RevealSection id="proof" className="bg-white py-20 sm:py-24 dark:bg-[#000000]">
      <div className="container-narrow">
        <div className="max-w-[680px]">
          <p className="caption-3 uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            Trust and accountability
          </p>
          <h2 className="heading-2 mt-2 text-surface-900 dark:text-white">
            Structured around completed sessions, not anonymous listings
          </h2>
          <p className="body-3 mt-4 text-surface-600 dark:text-surface-300">
            Clear request states, confirmed calendars, and verified feedback protect both teachers and learners.
          </p>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2">
          {proofs.map((item) => {
            const Icon = item.icon;
            return (
              <article
                key={item.title}
                className="flex gap-4 rounded-2xl border border-surface-200 bg-surface-50 p-6 dark:border-[#272727] dark:bg-[#181818]"
              >
                <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-lg', item.iconStyle)}>
                  <Icon size={20} weight="duotone" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="title-2 text-surface-900 dark:text-white">{item.title}</h3>
                  <p className="body-6 mt-2 text-surface-600 dark:text-surface-300">
                    {item.description}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </RevealSection>
  );
}
