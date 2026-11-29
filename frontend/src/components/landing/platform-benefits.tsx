import {
  Clock,
  CurrencyDollar,
  Lightbulb,
  ShieldCheck,
  UsersThree,
  VideoCamera,
} from '@phosphor-icons/react';
import { cn } from '@/lib/utils';
import { RevealSection } from './reveal';

const benefits = [
  {
    icon: CurrencyDollar,
    title: 'Zero tutoring fees',
    detail: 'Trade skills directly with classmates instead of paying hourly marketplace rates.',
    iconBox: 'bg-emerald-600 text-white',
    cardHover: 'hover:border-emerald-300',
  },
  {
    icon: VideoCamera,
    title: 'Automatic video rooms',
    detail: 'Every online session creates a ready Jitsi Meet link so both peers join in one click.',
    iconBox: 'bg-primary-600 text-white',
    cardHover: 'hover:border-primary-300',
  },
  {
    icon: Lightbulb,
    title: 'Gemini skill suggestions',
    detail: 'Receive tailored recommendations for complementary skills based on your major and goals.',
    iconBox: 'bg-lavender-600 text-white',
    cardHover: 'hover:border-lavender-300',
  },
  {
    icon: UsersThree,
    title: 'Explainable peer matching',
    detail: 'See exactly why a student matches your proficiency targets and preferred study schedule.',
    iconBox: 'bg-sky-600 text-white',
    cardHover: 'hover:border-sky-300',
  },
  {
    icon: Clock,
    title: 'Campus or online scheduling',
    detail: 'Pick an on campus study room or an online call, with email reminders when plans update.',
    iconBox: 'bg-amber-600 text-white',
    cardHover: 'hover:border-amber-300',
  },
  {
    icon: ShieldCheck,
    title: 'Verified session reviews',
    detail: 'Only students who complete a scheduled session can rate and review each other.',
    iconBox: 'bg-rose-600 text-white',
    cardHover: 'hover:border-rose-300',
  },
];

export function PlatformBenefits() {
  return (
    <RevealSection id="benefits" className="bg-lavender-50 py-20 sm:py-24 dark:bg-[#000000]">
      <div className="container-narrow">
        <div className="max-w-[680px]">
          <p className="caption-3 uppercase tracking-wider text-lavender-700 dark:text-lavender-400">
            Built for student schedules
          </p>
          <h2 className="heading-2 mt-2 text-surface-900 dark:text-white">
            Everything you need to exchange skills safely
          </h2>
          <p className="body-3 mt-4 text-surface-600 dark:text-surface-300">
            Designed around university coursework, flexible weeks, and trustworthy peer accountability.
          </p>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {benefits.map((item) => {
            const Icon = item.icon;
            return (
              <article
                key={item.title}
                className={cn(
                  'rounded-2xl border border-surface-200 bg-white p-6 shadow-soft transition-[transform,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 dark:border-[#272727] dark:bg-[#181818] dark:hover:border-[#313131]',
                  item.cardHover,
                )}
              >
                <span className={cn('flex h-10 w-10 items-center justify-center rounded-lg', item.iconBox)}>
                  <Icon size={20} weight="duotone" aria-hidden="true" />
                </span>
                <h3 className="title-2 mt-4 text-surface-900 dark:text-white">{item.title}</h3>
                <p className="body-6 mt-2 text-surface-600 dark:text-surface-300">{item.detail}</p>
              </article>
            );
          })}
        </div>
      </div>
    </RevealSection>
  );
}
