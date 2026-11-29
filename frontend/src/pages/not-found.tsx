import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowsLeftRight } from '@phosphor-icons/react';

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-white px-4 py-16 text-center dark:bg-[#000000]">
      <div className="max-w-md rounded-3xl border border-surface-200 bg-surface-50 p-8 dark:border-[#272727] dark:bg-[#181818]">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-primary-600 text-white">
          <ArrowsLeftRight size={24} weight="bold" aria-hidden="true" />
        </span>

        <p className="caption-3 mt-6 uppercase tracking-wider text-primary-600 dark:text-primary-400">
          Page not found
        </p>
        <h1 className="heading-3 mt-2 text-surface-900 dark:text-white">
          This route does not exist
        </h1>
        <p className="body-6 mt-3 text-surface-600 dark:text-surface-300">
          The page you tried to open may have moved or the address may contain a typo.
        </p>

        <div className="mt-6 flex justify-center gap-3">
          <Link
            to="/"
            className="button-md inline-flex items-center gap-2 rounded-xl bg-primary-600 px-3 py-2 text-white transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-primary-700 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-2"
          >
            <ArrowLeft size={16} weight="bold" aria-hidden="true" />
            Return home
          </Link>
        </div>
      </div>
    </div>
  );
}
