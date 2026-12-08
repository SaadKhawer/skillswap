import { Link } from 'react-router-dom';
import { ArrowsLeftRight, ArrowRight } from '@phosphor-icons/react';

export function Footer() {
  return (
    <footer className="bg-[#181818] py-16 text-white">
      <div className="container-wide">
        <div className="flex flex-col items-start justify-between gap-12 lg:flex-row">
          <div className="max-w-xs">
            <Link
              to="/"
              className="inline-flex items-center gap-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-600 text-white">
                <ArrowsLeftRight size={16} weight="bold" aria-hidden="true" />
              </span>
              <span className="title-2 text-white">SkillSwap</span>
            </Link>
            <p className="body-6 mt-4 text-surface-300">
              Free student skill exchange platform with matching, live chat, and automatic Jitsi video rooms.
            </p>
          </div>

          <div className="grid w-full grid-cols-2 gap-8 sm:grid-cols-3 sm:gap-12 lg:w-auto">
            <div>
              <p className="caption-3 uppercase tracking-wider text-surface-400">Platform</p>
              <div className="mt-4 flex flex-col gap-3">
                <a href="#problem" className="body-6 text-surface-300 transition-colors duration-300 hover:text-white">
                  Why SkillSwap
                </a>
                <a href="#benefits" className="body-6 text-surface-300 transition-colors duration-300 hover:text-white">
                  Benefits
                </a>
                <a href="#how-it-works" className="body-6 text-surface-300 transition-colors duration-300 hover:text-white">
                  How it works
                </a>
                <a href="#faq" className="body-6 text-surface-300 transition-colors duration-300 hover:text-white">
                  FAQ
                </a>
              </div>
            </div>

            <div>
              <p className="caption-3 uppercase tracking-wider text-surface-400">Account</p>
              <div className="mt-4 flex flex-col gap-3">
                <Link to="/login" className="body-6 text-surface-300 transition-colors duration-300 hover:text-white">
                  Log in
                </Link>
                <Link to="/register" className="body-6 text-surface-300 transition-colors duration-300 hover:text-white">
                  Create free account
                </Link>
                <Link to="/forgot-password" className="body-6 text-surface-300 transition-colors duration-300 hover:text-white">
                  Reset password
                </Link>
              </div>
            </div>

            <div>
              <p className="caption-3 uppercase tracking-wider text-surface-400">Legal</p>
              <div className="mt-4 flex flex-col gap-3">
                <Link to="/privacy" className="body-6 text-surface-300 transition-colors duration-300 hover:text-white">
                  Privacy policy
                </Link>
                <Link to="/terms" className="body-6 text-surface-300 transition-colors duration-300 hover:text-white">
                  Terms of use
                </Link>
              </div>
            </div>
          </div>

          <div className="w-full rounded-2xl border border-[#313131] bg-[#1F1F1F] p-5 sm:p-6 lg:w-auto">
            <p className="title-3 text-white">Ready to exchange skills</p>
            <p className="caption-2 mt-2 text-surface-300">Join fellow students learning without tuition fees.</p>
            <Link
              to="/register"
              className="button-sm mt-4 inline-flex items-center gap-2 rounded-xl bg-primary-600 px-3 py-2 text-white transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-primary-700 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
            >
              Create free account
              <ArrowRight size={14} weight="bold" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#272727] bg-[#1F1F1F] px-6 py-4 sm:flex-row sm:items-center">
          <p className="caption-4 text-surface-400">
            SkillSwap {new Date().getFullYear()}. Built for students, by students.
          </p>
          <p className="caption-4 text-surface-400">
            No fees. No tutoring commissions. Pure skill exchange.
          </p>
        </div>
      </div>
    </footer>
  );
}
