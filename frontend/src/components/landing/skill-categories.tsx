import {
  Briefcase,
  Calculator,
  Camera,
  Code,
  Flask,
  GraduationCap,
  MusicNotes,
  Palette,
  PenNib,
  Translate,
} from '@phosphor-icons/react';
import { cn } from '@/lib/utils';
import { RevealSection } from './reveal';

const disciplines = [
  { label: 'Programming', icon: Code, iconStyle: 'bg-primary-600 text-white' },
  { label: 'Design', icon: Palette, iconStyle: 'bg-lavender-600 text-white' },
  { label: 'Languages', icon: Translate, iconStyle: 'bg-emerald-600 text-white' },
  { label: 'Mathematics', icon: Calculator, iconStyle: 'bg-amber-600 text-white' },
  { label: 'Science', icon: Flask, iconStyle: 'bg-sky-600 text-white' },
  { label: 'Writing', icon: PenNib, iconStyle: 'bg-rose-600 text-white' },
  { label: 'Business', icon: Briefcase, iconStyle: 'bg-surface-800 text-white' },
  { label: 'Music', icon: MusicNotes, iconStyle: 'bg-violet-600 text-white' },
  { label: 'Photography', icon: Camera, iconStyle: 'bg-pink-600 text-white' },
  { label: 'Exam prep', icon: GraduationCap, iconStyle: 'bg-teal-600 text-white' },
];

export function SkillCategories() {
  return (
    <RevealSection id="categories" className="bg-surface-50 py-20 sm:py-24 dark:bg-[#181818]">
      <div className="container-narrow">
        <div className="max-w-[680px]">
          <p className="caption-3 uppercase tracking-wider text-primary-600 dark:text-primary-400">
            Academic breadth
          </p>
          <h2 className="heading-2 mt-2 text-surface-900 dark:text-white">
            Skills across every department
          </h2>
          <p className="body-3 mt-4 text-surface-600 dark:text-surface-300">
            Exchange technical coursework, spoken languages, creative tools, and interview coaching across majors.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5">
          {disciplines.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className="flex items-center gap-3 rounded-2xl border border-surface-200 bg-white p-4 shadow-soft transition-[transform,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:border-primary-300 dark:border-[#272727] dark:bg-[#1F1F1F] dark:hover:border-[#313131]"
              >
                <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-lg', item.iconStyle)}>
                  <Icon size={18} weight="duotone" aria-hidden="true" />
                </span>
                <span className="title-4 text-surface-900 dark:text-white">{item.label}</span>
              </div>
            );
          })}
        </div>
      </div>
    </RevealSection>
  );
}
