import { DollarSign, Users, Clock, Shield } from 'lucide-react';

const benefits = [
  {
    icon: DollarSign,
    title: 'Completely free',
    description: 'No subscriptions, no fees. SkillSwap runs on knowledge exchange, not money.',
  },
  {
    icon: Users,
    title: 'Peer-to-peer learning',
    description: 'Learn from students who understand your perspective — they were recently where you are.',
  },
  {
    icon: Clock,
    title: 'Flexible scheduling',
    description: 'Book sessions that fit your timetable. Meet on campus, online, or wherever works best.',
  },
  {
    icon: Shield,
    title: 'Trusted community',
    description: 'Verified student profiles, session reviews, and a reputation system you can rely on.',
  },
];

export function PlatformBenefits() {
  return (
    <section id="benefits" className="border-t border-surface-100 bg-surface-50/50 py-16 sm:py-20">
      <div className="container-narrow">
        <div className="text-center">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary-600">Benefits</p>
          <h2 className="mt-2 text-2xl font-bold text-surface-900 sm:text-3xl">
            Why students choose SkillSwap
          </h2>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2">
          {benefits.map((benefit, index) => (
            <div
              key={index}
              className="flex gap-4 rounded-xl border border-surface-100 bg-white p-5"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-50">
                <benefit.icon className="h-5 w-5 text-primary-600" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-surface-900">{benefit.title}</h3>
                <p className="mt-1 text-sm text-surface-500 leading-relaxed">{benefit.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

