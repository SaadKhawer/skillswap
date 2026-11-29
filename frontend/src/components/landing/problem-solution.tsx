import { CheckCircle, WarningCircle } from '@phosphor-icons/react';
import { RevealSection } from './reveal';

export function ProblemSolutionSection() {
  return (
    <RevealSection id="problem" className="bg-white py-20 sm:py-24 dark:bg-[#181818]">
      <div className="container-narrow">
        <div className="max-w-[680px]">
          <p className="caption-3 uppercase tracking-wider text-primary-600 dark:text-primary-400">
            Why students switch
          </p>
          <h2 className="heading-2 mt-2 text-surface-900 dark:text-white">
            Private tutoring costs too much. Scattered group chats lead nowhere.
          </h2>
          <p className="body-3 mt-4 text-surface-600 dark:text-surface-300">
            Every campus already holds the knowledge you need, divided across different majors and semesters.
            SkillSwap turns isolated study requests into structured mutual swaps.
          </p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-2">
          <article className="rounded-2xl border border-rose-200 bg-rose-50 p-6 dark:border-[#313131] dark:bg-[#1F1F1F]">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-rose-600 text-white">
                <WarningCircle size={20} weight="duotone" aria-hidden="true" />
              </span>
              <h3 className="title-2 text-surface-900 dark:text-white">Without SkillSwap</h3>
            </div>
            <ul className="mt-6 space-y-3">
              <li className="body-6 text-surface-700 dark:text-surface-300">
                Paying steep hourly tutoring rates for help a senior student already knows.
              </li>
              <li className="body-6 text-surface-700 dark:text-surface-300">
                Posting in noisy messaging groups with no clear skill level or schedule match.
              </li>
              <li className="body-6 text-surface-700 dark:text-surface-300">
                Copying meeting links across five tabs with zero accountability or feedback.
              </li>
            </ul>
          </article>

          <article className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 dark:border-[#313131] dark:bg-[#272727]">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-600 text-white">
                <CheckCircle size={20} weight="duotone" aria-hidden="true" />
              </span>
              <h3 className="title-2 text-surface-900 dark:text-white">With SkillSwap</h3>
            </div>
            <ul className="mt-6 space-y-3">
              <li className="body-6 text-surface-800 dark:text-surface-200">
                Offer a subject you know well and trade directly for a skill you want to build.
              </li>
              <li className="body-6 text-surface-800 dark:text-surface-200">
                Transparent match scoring ranks mutual compatibility, department, and availability.
              </li>
              <li className="body-6 text-surface-800 dark:text-surface-200">
                Schedule once to generate an instant Jitsi video room, live chat, and email confirmation.
              </li>
            </ul>
          </article>
        </div>
      </div>
    </RevealSection>
  );
}
