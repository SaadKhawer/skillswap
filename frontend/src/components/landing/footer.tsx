import { Link } from 'react-router-dom';
import { Repeat2 } from 'lucide-react';

export function Footer() {
  return (
    <footer className="border-t border-surface-100 bg-white py-10">
      <div className="container-wide">
        <div className="flex flex-col items-center justify-between gap-6 sm:flex-row">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary-600">
              <Repeat2 className="h-3.5 w-3.5 text-white" />
            </div>
            <span className="text-sm font-semibold text-surface-900">SkillSwap</span>
          </div>

          <nav className="flex items-center gap-6">
            <a href="#how-it-works" className="text-sm text-surface-500 hover:text-surface-700">
              How it works
            </a>
            <a href="#categories" className="text-sm text-surface-500 hover:text-surface-700">
              Categories
            </a>
            <a href="#benefits" className="text-sm text-surface-500 hover:text-surface-700">
              Benefits
            </a>
            <Link to="/login" className="text-sm text-surface-500 hover:text-surface-700">
              Log in
            </Link>
          </nav>

          <p className="text-xs text-surface-400">
            &copy; {new Date().getFullYear()} SkillSwap. Built for students, by students.
          </p>
        </div>
      </div>
    </footer>
  );
}

