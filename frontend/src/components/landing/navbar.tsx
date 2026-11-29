import { Link } from 'react-router-dom';
import { ArrowRight, Repeat2 } from 'lucide-react';
import { Button } from '@/components/ui';

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-surface-100 bg-white/80 backdrop-blur-md">
      <div className="container-wide flex h-14 items-center justify-between">
        <Link to="/" className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-600">
            <Repeat2 className="h-4 w-4 text-white" />
          </div>
          <span className="text-lg font-semibold text-surface-900">SkillSwap</span>
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          <a href="#how-it-works" className="text-sm text-surface-600 hover:text-surface-900 transition-colors">
            How it works
          </a>
          <a href="#categories" className="text-sm text-surface-600 hover:text-surface-900 transition-colors">
            Categories
          </a>
          <a href="#benefits" className="text-sm text-surface-600 hover:text-surface-900 transition-colors">
            Benefits
          </a>
        </nav>

        <div className="flex items-center gap-3">
          <Link to="/login">
            <Button variant="ghost" size="sm">Log in</Button>
          </Link>
          <Link to="/register">
            <Button size="sm">
              Get started
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        </div>
      </div>
    </header>
  );
}

