import {
  FaqSection,
  FinalCtaSection,
  Footer,
  HeroSection,
  HowItWorks,
  Navbar,
  PlatformBenefits,
  ProblemSolutionSection,
  ProofSection,
  SkillCategories,
  TaglineRevealSection,
} from '@/components/landing';

export default function LandingPage() {
  return (
    <div className="min-h-screen overflow-x-clip bg-white text-surface-900 dark:bg-[#000000] dark:text-white">
      <a
        href="#main-content"
        className="button-sm sr-only fixed left-4 top-4 z-50 rounded-xl bg-primary-600 px-3 py-2 text-white focus:not-sr-only focus:outline-none focus:ring-2 focus:ring-primary-600 focus:ring-offset-2"
      >
        Skip to content
      </a>

      <Navbar />

      <main id="main-content">
        <HeroSection />
        <ProblemSolutionSection />
        <PlatformBenefits />
        <TaglineRevealSection />
        <HowItWorks />
        <SkillCategories />
        <ProofSection />
        <FaqSection />
        <FinalCtaSection />
      </main>

      <Footer />
    </div>
  );
}
