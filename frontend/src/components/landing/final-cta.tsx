import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle } from '@phosphor-icons/react';
import { RevealSection } from './reveal';

export function FinalCtaSection() {
  return (
    <RevealSection className="bg-white py-20 sm:py-24 dark:bg-[#000000]">
      <div className="container-narrow">
        <div className="rounded-3xl border border-primary-700 bg-primary-600 p-8 text-white shadow-modal sm:p-12 dark:border-[#313131] dark:bg-[#181818]">
          <div className="max-w-[680px]">
            <h2 className="heading-2 text-white">
              Start trading skills with classmates today
            </h2>
            <p className="body-3 mt-4 text-primary-100">
              Create your profile in under two minutes, choose a skill you can teach, and send your first exchange request.
            </p>

            <div className="mt-8 flex flex-col items-start gap-4 sm:flex-row sm:items-center">
              <Link
                to="/register"
                className="button-md inline-flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-primary-700 shadow-card transition-[transform,background-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-primary-50 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-primary-600"
              >
                Create free account
                <ArrowRight size={16} weight="bold" aria-hidden="true" />
              </Link>
              <div className="flex flex-wrap items-center gap-4">
                <span className="caption-1 flex items-center gap-1 text-primary-100">
                  <CheckCircle size={16} weight="fill" className="text-emerald-300" aria-hidden="true" />
                  Always free
                </span>
                <span className="caption-1 flex items-center gap-1 text-primary-100">
                  <CheckCircle size={16} weight="fill" className="text-emerald-300" aria-hidden="true" />
                  Cancel sessions anytime
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </RevealSection>
  );
}
