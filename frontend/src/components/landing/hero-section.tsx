import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui';

export function HeroSection() {
  return (
    <section className="relative overflow-hidden bg-white py-20 sm:py-28">
      {/* Subtle background accent */}
      <div className="absolute inset-0 -z-10">
        <div className="absolute top-0 right-0 h-[500px] w-[500px] -translate-y-1/4 translate-x-1/4 rounded-full bg-primary-50/60 blur-3xl" />
        <div className="absolute bottom-0 left-0 h-[400px] w-[400px] translate-y-1/4 -translate-x-1/4 rounded-full bg-lavender-50/40 blur-3xl" />
      </div>

      <div className="container-narrow text-center">
        <div className="mx-auto inline-flex items-center gap-1.5 rounded-full border border-primary-100 bg-primary-50/50 px-3 py-1 text-xs font-medium text-primary-700 mb-6">
          <Sparkles className="h-3 w-3" />
          Free peer-to-peer learning platform
        </div>

        <h1 className="mx-auto max-w-3xl text-4xl font-bold tracking-tight text-surface-900 sm:text-5xl">
          Learn any skill from fellow students.{' '}
          <span className="text-primary-600">Teach what you know.</span>
        </h1>

        <p className="mx-auto mt-5 max-w-xl text-base text-surface-500 leading-relaxed">
          SkillSwap connects students who want to learn with students who can teach — 
          no money involved. Exchange knowledge, build connections, grow together.
        </p>

        <div className="mt-8 flex items-center justify-center gap-3">
          <Link to="/register">
            <Button size="xl">
              Start swapping skills
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
          <a href="#how-it-works">
            <Button variant="outline" size="xl">
              Learn more
            </Button>
          </a>
        </div>
      </div>
    </section>
  );
}

