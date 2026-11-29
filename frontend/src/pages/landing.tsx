import { Navbar, HeroSection, HowItWorks, SkillCategories, PlatformBenefits, Footer } from '@/components/landing';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <HeroSection />
      <HowItWorks />
      <SkillCategories />
      <PlatformBenefits />
      <Footer />
    </div>
  );
}

