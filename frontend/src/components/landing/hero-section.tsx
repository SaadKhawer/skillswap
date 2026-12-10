import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowsLeftRight,
  CalendarCheck,
  ChatCircleDots,
  CheckCircle,
  VideoCamera,
} from '@phosphor-icons/react';

export function HeroSection() {
  return (
    <section className="relative overflow-hidden bg-primary-50 pt-28 pb-16 sm:pt-28 sm:pb-24 dark:bg-[#000000]">
      {/* Decorative ambient glow, blurred photo collage, and readability overlays */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
      >
        {/* Ambient purple depth blobs behind the collage */}
        <div className="absolute -left-24 -top-24 h-[500px] w-[500px] rounded-full bg-[#6C5CE7]/15 blur-[100px]" />
        <div className="absolute -bottom-24 -right-24 h-[500px] w-[500px] rounded-full bg-[#6C5CE7]/15 blur-[100px]" />

        {/* Lightly softened 3-photo collage (hidden below 768px for clean mobile performance) */}
        <div className="hidden md:block absolute inset-0 opacity-75 blur-[1px] saturate-[1.08]">
          <div className="absolute left-[3%] top-6 h-[280px] w-[400px] -rotate-[4deg] overflow-hidden rounded-3xl border border-white/70 shadow-elevated dark:border-white/15">
            <img
              src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=800&q=70"
              alt=""
              loading="eager"
              className="h-full w-full object-cover"
            />
          </div>

          <div className="absolute right-[3%] top-4 h-[260px] w-[380px] rotate-[3deg] overflow-hidden rounded-3xl border border-white/70 shadow-elevated dark:border-white/15">
            <img
              src="https://images.unsplash.com/photo-1587620962725-abab7fe55159?auto=format&fit=crop&w=800&q=70"
              alt=""
              loading="eager"
              className="h-full w-full object-cover"
            />
          </div>

          <div className="absolute bottom-4 left-1/2 h-[240px] w-[min(86vw,820px)] -translate-x-1/2 rotate-[1deg] overflow-hidden rounded-3xl border border-white/70 shadow-elevated dark:border-white/15">
            <img
              src="https://images.unsplash.com/photo-1600880292203-757bb62b4baf?auto=format&fit=crop&w=800&q=70"
              alt=""
              loading="eager"
              className="h-full w-full object-cover"
            />
          </div>
        </div>

        {/* Light gradient overlay keeping photos clearly visible while fading smoothly at bottom edge */}
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(238,240,255,0.28)_0%,rgba(238,240,255,0.45)_55%,rgba(238,240,255,0.88)_90%,#EEF0FF_100%)] dark:bg-[linear-gradient(180deg,rgba(0,0,0,0.40)_0%,rgba(0,0,0,0.58)_60%,rgba(0,0,0,0.92)_90%,#000000_100%)]" />

        {/* Focused radial scrim behind foreground copy so text stays sharp without hiding the collage */}
        <div className="hidden md:block absolute left-[5%] top-1/2 h-[400px] w-[580px] -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(238,240,255,0.86)_0%,rgba(238,240,255,0.55)_45%,transparent_72%)] dark:bg-[radial-gradient(circle,rgba(0,0,0,0.82)_0%,rgba(0,0,0,0.48)_48%,transparent_74%)]" />
        <div className="hidden lg:block absolute right-[2%] top-1/2 h-[420px] w-[460px] -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.45)_0%,rgba(238,240,255,0.2)_45%,transparent_72%)] dark:bg-[radial-gradient(circle,rgba(0,0,0,0.65)_0%,rgba(0,0,0,0.35)_50%,transparent_75%)]" />
      </div>

      <div className="container-narrow relative z-[1]">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-12">
          {/* Left column: Clear editorial eyebrow, headline, single primary CTA */}
          <div className="lg:col-span-7">
            <p className="caption-3 inline-block rounded-lg border border-primary-200 bg-white px-3 py-1 uppercase tracking-wider text-primary-700 dark:border-[#313131] dark:bg-[#181818] dark:text-primary-300">
              University skill exchange
            </p>

            <h1 className="heading-1 mt-4 max-w-[680px] text-surface-900 dark:text-white">
              Learn any skill
              <br />
              from fellow students.
              <br />
              <span className="text-primary-600 dark:text-primary-400">
                Teach what you know.
              </span>
            </h1>

            <p className="body-3 mt-6 max-w-[680px] text-surface-700 dark:text-surface-300">
              Trade an hour of React, calculus, or spoken English for design, Python, or exam prep.
              Match with fellow students, chat live, and meet in automatic Jitsi video rooms without fees.
            </p>

            {/* Single primary CTA above the fold */}
            <div className="mt-8 flex flex-col items-start gap-4 sm:flex-row sm:items-center">
              <Link
                to="/register"
                className="button-md inline-flex items-center gap-2 rounded-xl bg-primary-600 px-3 py-2 text-white shadow-card transition-[transform,background-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-primary-700 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-2"
              >
                Create free account
                <ArrowRight size={16} weight="bold" aria-hidden="true" />
              </Link>
              <span className="caption-1 flex items-center gap-2 text-surface-700 dark:text-surface-300">
                <CheckCircle size={16} weight="fill" className="text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                Zero tuition fees or credit cards
              </span>
            </div>
          </div>

          {/* Right column: Portal-matched deep indigo showcase card */}
          <aside className="lg:col-span-5" aria-label="Skill exchange workspace preview">
            <div className="rounded-3xl border border-primary-700 bg-primary-600 p-4 shadow-modal dark:border-[#313131] dark:bg-[#181818]">
              <div className="space-y-3">
                {/* Preview header */}
                <div className="flex items-center justify-between rounded-lg border border-primary-500 bg-primary-700 p-3 text-white dark:border-[#313131] dark:bg-[#1F1F1F]">
                  <div className="flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-primary-600">
                      <ArrowsLeftRight size={16} weight="bold" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="title-4 text-white">Skill swap workspace</p>
                      <p className="caption-5 text-primary-100">
                        Matched by teaching skill and goal
                      </p>
                    </div>
                  </div>
                  <span className="caption-3 rounded-full bg-emerald-500 px-2 py-1 text-white">
                    Accepted
                  </span>
                </div>

                {/* Exchange pair */}
                <div className="rounded-lg border border-primary-100 bg-white p-4 dark:border-[#313131] dark:bg-[#1F1F1F]">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="caption-4 text-surface-500 dark:text-surface-400">You teach</p>
                      <p className="body-1 text-surface-900 dark:text-white">Python basics</p>
                    </div>
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-600 dark:bg-[#272727] dark:text-primary-400">
                      <ArrowsLeftRight size={16} weight="bold" aria-hidden="true" />
                    </span>
                    <div className="text-right">
                      <p className="caption-4 text-surface-500 dark:text-surface-400">You learn</p>
                      <p className="body-1 text-lavender-700 dark:text-lavender-400">UI design in Figma</p>
                    </div>
                  </div>
                </div>

                {/* Video + Email tiles */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 dark:border-[#313131] dark:bg-[#1F1F1F]">
                    <VideoCamera size={18} weight="duotone" className="text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                    <p className="title-4 mt-2 text-surface-900 dark:text-white">Jitsi video room</p>
                    <p className="caption-5 mt-1 text-surface-600 dark:text-surface-400">
                      Instant link ready
                    </p>
                  </div>
                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 dark:border-[#313131] dark:bg-[#1F1F1F]">
                    <CalendarCheck size={18} weight="duotone" className="text-amber-700 dark:text-amber-400" aria-hidden="true" />
                    <p className="title-4 mt-2 text-surface-900 dark:text-white">Email reminder</p>
                    <p className="caption-5 mt-1 text-surface-600 dark:text-surface-400">
                      Sent to both peers
                    </p>
                  </div>
                </div>

                {/* Chat / Gemini bar */}
                <div className="flex items-center gap-2 rounded-lg border border-lavender-200 bg-lavender-50 p-3 dark:border-[#313131] dark:bg-[#272727]">
                  <ChatCircleDots size={18} weight="duotone" className="shrink-0 text-lavender-700 dark:text-lavender-400" aria-hidden="true" />
                  <p className="caption-4 text-surface-800 dark:text-surface-100">
                    Gemini suggests TypeScript to unlock more peer matches
                  </p>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
