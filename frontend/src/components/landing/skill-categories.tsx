import {
  Code2, Palette, Globe, Music, Calculator, FlaskConical,
  PenTool, Briefcase, Camera, Dumbbell, ChefHat, Sparkles,
} from 'lucide-react';

const iconMap: Record<string, React.ElementType> = {
  Code2, Palette, Globe, Music, Calculator, FlaskConical,
  PenTool, Briefcase, Camera, Dumbbell, ChefHat, Sparkles,
};

const categories = [
  { label: 'Programming', icon: 'Code2', color: 'bg-blue-50 text-blue-600' },
  { label: 'Design', icon: 'Palette', color: 'bg-pink-50 text-pink-600' },
  { label: 'Languages', icon: 'Globe', color: 'bg-emerald-50 text-emerald-600' },
  { label: 'Music', icon: 'Music', color: 'bg-violet-50 text-violet-600' },
  { label: 'Mathematics', icon: 'Calculator', color: 'bg-amber-50 text-amber-600' },
  { label: 'Science', icon: 'FlaskConical', color: 'bg-cyan-50 text-cyan-600' },
  { label: 'Writing', icon: 'PenTool', color: 'bg-orange-50 text-orange-600' },
  { label: 'Business', icon: 'Briefcase', color: 'bg-slate-100 text-slate-600' },
  { label: 'Photography', icon: 'Camera', color: 'bg-rose-50 text-rose-600' },
  { label: 'Fitness', icon: 'Dumbbell', color: 'bg-lime-50 text-lime-600' },
  { label: 'Cooking', icon: 'ChefHat', color: 'bg-red-50 text-red-600' },
  { label: 'Other', icon: 'Sparkles', color: 'bg-primary-50 text-primary-600' },
];

export function SkillCategories() {
  return (
    <section id="categories" className="border-t border-surface-100 bg-white py-16 sm:py-20">
      <div className="container-narrow">
        <div className="text-center">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary-600">Categories</p>
          <h2 className="mt-2 text-2xl font-bold text-surface-900 sm:text-3xl">
            Skills across every discipline
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-sm text-surface-500">
            From coding to cooking, students on SkillSwap teach and learn across dozens of categories.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {categories.map((cat) => {
            const Icon = iconMap[cat.icon] || Sparkles;
            return (
              <div
                key={cat.label}
                className="group flex flex-col items-center rounded-xl border border-surface-100 bg-white p-4 transition-colors hover:border-primary-200 hover:bg-primary-50/30"
              >
                <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${cat.color}`}>
                  <Icon className="h-4 w-4" />
                </div>
                <span className="mt-2.5 text-xs font-medium text-surface-700 group-hover:text-primary-700">
                  {cat.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

