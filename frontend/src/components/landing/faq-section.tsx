import { useState } from 'react';
import { CaretDown } from '@phosphor-icons/react';
import { cn } from '@/lib/utils';
import { RevealSection } from './reveal';

const FAQS = [
  {
    question: 'Does SkillSwap charge any subscription or session fee?',
    answer:
      'No. SkillSwap has no payments, subscriptions, or tutor commissions. Every exchange runs strictly on reciprocal knowledge sharing between students.',
  },
  {
    question: 'What if I am still a student and not an expert yet?',
    answer:
      'You do not need to be a senior specialist. First year coding, spreadsheet modeling, essay proofreading, or conversational language practice are among the most requested topics on campus.',
  },
  {
    question: 'How do online video sessions work?',
    answer:
      'When you schedule an online session and leave the meeting link blank, SkillSwap automatically generates a free Jitsi Meet video room for both students. You can join right inside the session page or open it in a new browser tab.',
  },
  {
    question: 'Can we meet on campus instead of video?',
    answer:
      'Yes. Choose the campus option when scheduling a session and enter your preferred library room, lab, or study hall.',
  },
  {
    question: 'How do AI skill suggestions help me find matches?',
    answer:
      'SkillSwap sends your current teaching skills, learning goals, and academic profile to Google Gemini to recommend complementary skills you can learn or teach, helping you match with more students.',
  },
  {
    question: 'Will I miss exchange requests or schedule updates?',
    answer:
      'You receive live notifications inside the app as well as email alerts when a peer sends a request, accepts your swap, or updates a session time. You can pause email alerts anytime in Settings.',
  },
  {
    question: 'What happens if my timetable changes before a session?',
    answer:
      'Either student can reschedule a scheduled session or cancel it directly from the session details view, which notifies your exchange partner right away.',
  },
  {
    question: 'How does SkillSwap keep exchanges respectful and safe?',
    answer:
      'Reviews are restricted to completed sessions only, and every profile, conversation, and review includes a report option handled by platform moderators.',
  },
];

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <RevealSection id="faq" className="bg-primary-50 py-20 sm:py-24 dark:bg-[#181818]">
      <div className="container-narrow">
        <div className="max-w-[680px]">
          <p className="caption-3 uppercase tracking-wider text-primary-700 dark:text-primary-400">
            Questions and answers
          </p>
          <h2 className="heading-2 mt-2 text-surface-900 dark:text-white">
            Common questions from students
          </h2>
          <p className="body-3 mt-4 text-surface-700 dark:text-surface-300">
            Clear answers about matching, video rooms, scheduling, and community safety.
          </p>
        </div>

        <div className="mt-12 grid gap-4 md:grid-cols-2">
          {FAQS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <article
                key={item.question}
                className="rounded-2xl border border-primary-200 bg-white p-4 shadow-soft dark:border-[#272727] dark:bg-[#1F1F1F]"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="flex w-full items-start justify-between gap-4 rounded-lg p-2 text-left transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-primary-50 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600 dark:hover:bg-[#272727]"
                >
                  <span className="title-3 text-surface-900 dark:text-white">{item.question}</span>
                  <CaretDown
                    size={18}
                    weight="bold"
                    aria-hidden="true"
                    className={cn(
                      'mt-1 shrink-0 text-primary-600 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] dark:text-primary-400',
                      isOpen ? 'rotate-180' : 'rotate-0',
                    )}
                  />
                </button>

                {isOpen && (
                  <p className="body-6 mt-2 px-2 pb-2 text-surface-600 dark:text-surface-300">
                    {item.answer}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      </div>
    </RevealSection>
  );
}
