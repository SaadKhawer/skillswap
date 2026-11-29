import { UserPlus, Search, CalendarCheck } from 'lucide-react';

const steps = [
  {
    icon: UserPlus,
    title: 'Create your profile',
    description: 'Sign up and list the skills you can teach and the ones you want to learn.',
  },
  {
    icon: Search,
    title: 'Find a match',
    description: 'Browse students offering the skills you need or discover new ones to pick up.',
  },
  {
    icon: CalendarCheck,
    title: 'Schedule & learn',
    description: 'Book a session, meet up, and start exchanging knowledge — completely free.',
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="border-t border-surface-100 bg-surface-50/50 py-16 sm:py-20">
      <div className="container-narrow">
        <div className="text-center">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary-600">How it works</p>
          <h2 className="mt-2 text-2xl font-bold text-surface-900 sm:text-3xl">
            Three simple steps to start learning
          </h2>
        </div>

        <div className="mt-12 grid gap-8 sm:grid-cols-3">
          {steps.map((step, index) => (
            <div key={index} className="relative text-center">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-primary-600 text-white">
                <step.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-sm font-semibold text-surface-900">{step.title}</h3>
              <p className="mt-2 text-sm text-surface-500 leading-relaxed">{step.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

