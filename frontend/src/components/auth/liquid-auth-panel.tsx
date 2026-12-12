import { cn } from '@/lib/utils';

const RIGHT_BLOB_PATH =
  'M 112,0 L 560,0 C 560,95 560,150 560,220 C 560,305 560,385 560,455 C 560,520 560,565 560,600 L 82,600 C 138,505 18,435 72,335 C 122,240 16,155 68,78 C 92,42 104,18 112,0 Z';

const LEFT_BLOB_PATH =
  'M 0,0 L 448,0 C 464,36 534,88 488,178 C 436,278 544,352 478,448 C 434,512 496,562 468,600 L 0,600 C 0,515 0,425 0,335 C 0,240 0,155 0,78 C 0,42 0,18 0,0 Z';

export interface LiquidPanelCopy {
  title: string;
  subtitle: string;
  buttonText: string;
}

interface LiquidAuthPanelProps {
  isRegister: boolean;
  onToggleMode: () => void;
  signInCopy?: LiquidPanelCopy;
  createAccountCopy?: LiquidPanelCopy;
}

const DEFAULT_SIGN_IN_COPY: LiquidPanelCopy = {
  title: 'Hello, Friend',
  subtitle: 'Enter your personal details and start exchanging skills with fellow students.',
  buttonText: 'Create account',
};

const DEFAULT_CREATE_ACCOUNT_COPY: LiquidPanelCopy = {
  title: 'Welcome Back',
  subtitle: 'Already have a SkillSwap account? Sign in to keep learning and teaching.',
  buttonText: 'Sign in',
};

/**
 * Reusable animated Navy (#0F1B3D) liquid-blob split panel for Login / Create Account cards.
 * Desktop uses smooth SVG bezier path morphing + floating orbit bubbles; mobile falls back cleanly.
 */
export function LiquidAuthPanel({
  isRegister,
  onToggleMode,
  signInCopy = DEFAULT_SIGN_IN_COPY,
  createAccountCopy = DEFAULT_CREATE_ACCOUNT_COPY,
}: LiquidAuthPanelProps) {
  const activeCopy = isRegister ? createAccountCopy : signInCopy;

  return (
    <>
      {/* Mobile Stacked Navy Header (simple fade/slide, no heavy blob morph) */}
      <div className="relative overflow-hidden rounded-b-[28px] bg-[#0F1B3D] px-6 py-8 text-center text-white md:hidden">
        <div
          aria-hidden="true"
          className="liquid-bubble-1 pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-white/10"
        />
        <div
          aria-hidden="true"
          className="liquid-bubble-2 pointer-events-none absolute -bottom-12 -left-8 h-32 w-32 rounded-full bg-white/[0.08]"
        />

        <div className="relative z-10">
          <h2 className="text-2xl font-bold tracking-tight">{activeCopy.title}</h2>
          <p className="mx-auto mt-1.5 max-w-xs text-xs leading-relaxed text-white/80">
            {activeCopy.subtitle}
          </p>
          <button
            type="button"
            onClick={onToggleMode}
            className="mt-4 rounded-xl border border-white/80 bg-transparent px-7 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/15 focus:outline-none focus:ring-2 focus:ring-white/50"
          >
            {activeCopy.buttonText}
          </button>
        </div>
      </div>

      {/* Desktop Morphing Liquid Blob Panel (width 56% slides 44% across the card) */}
      <div
        className={cn(
          'liquid-panel-track pointer-events-none absolute inset-y-0 left-0 z-20 hidden w-[56%] transition-transform duration-[850ms] ease-[cubic-bezier(0.45,0,0.2,1)] md:block',
          isRegister ? 'translate-x-0' : 'translate-x-[78.57%]',
        )}
      >
        {/* SVG Liquid Blob Silhouette + Clipped Orbit Bubbles */}
        <svg
          viewBox="0 0 560 600"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="absolute inset-0 h-full w-full drop-shadow-sm"
        >
          <defs>
            <mask id="liquid-panel-mask">
              <rect width="560" height="600" fill="black" />
              <path
                className="liquid-blob-path"
                fill="white"
                d={isRegister ? LEFT_BLOB_PATH : RIGHT_BLOB_PATH}
                style={{ d: `path("${isRegister ? LEFT_BLOB_PATH : RIGHT_BLOB_PATH}")` }}
              />
            </mask>
          </defs>

          <g mask="url(#liquid-panel-mask)">
            <rect width="560" height="600" fill="#0F1B3D" />
            <circle
              cx={isRegister ? 150 : 410}
              cy={130}
              r={135}
              fill="rgba(255,255,255,0.09)"
              className="liquid-bubble-1 origin-center"
            />
            <circle
              cx={isRegister ? 310 : 250}
              cy={340}
              r={165}
              fill="rgba(255,255,255,0.07)"
              className="liquid-bubble-2 origin-center"
            />
            <circle
              cx={isRegister ? 120 : 440}
              cy={510}
              r={110}
              fill="rgba(255,255,255,0.12)"
              className="liquid-bubble-3 origin-center"
            />
          </g>
        </svg>

        {/* Cross-fading Panel Copy */}
        <div
          className={cn(
            'relative z-10 flex h-full w-full items-center justify-center px-12 text-center text-white',
            isRegister ? 'pr-20' : 'pl-20',
          )}
        >
          {/* Sign In State Copy ("Hello, Friend") */}
          <div
            className={cn(
              'liquid-form-fade pointer-events-auto flex max-w-xs flex-col items-center transition-[opacity,transform] duration-500 ease-in-out',
              !isRegister
                ? 'translate-y-0 opacity-100'
                : 'pointer-events-none absolute -translate-y-3 opacity-0',
            )}
          >
            <h2 className="text-3xl font-bold tracking-tight">{signInCopy.title}</h2>
            <p className="mt-3 text-sm leading-relaxed text-white/80">{signInCopy.subtitle}</p>
            <button
              type="button"
              onClick={onToggleMode}
              tabIndex={!isRegister ? 0 : -1}
              className="mt-7 rounded-xl border-2 border-white/85 bg-transparent px-9 py-2.5 text-sm font-semibold text-white transition-all hover:bg-white/15 active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-white/60"
            >
              {signInCopy.buttonText}
            </button>
          </div>

          {/* Create Account State Copy ("Welcome Back") */}
          <div
            className={cn(
              'liquid-form-fade pointer-events-auto flex max-w-xs flex-col items-center transition-[opacity,transform] duration-500 ease-in-out',
              isRegister
                ? 'translate-y-0 opacity-100'
                : 'pointer-events-none absolute translate-y-3 opacity-0',
            )}
          >
            <h2 className="text-3xl font-bold tracking-tight">{createAccountCopy.title}</h2>
            <p className="mt-3 text-sm leading-relaxed text-white/80">
              {createAccountCopy.subtitle}
            </p>
            <button
              type="button"
              onClick={onToggleMode}
              tabIndex={isRegister ? 0 : -1}
              className="mt-7 rounded-xl border-2 border-white/85 bg-transparent px-9 py-2.5 text-sm font-semibold text-white transition-all hover:bg-white/15 active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-white/60"
            >
              {createAccountCopy.buttonText}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
