import { Link } from 'react-router-dom';
import { ArrowLeft } from '@phosphor-icons/react';
import { Footer, Navbar } from '@/components/landing';

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-white text-surface-900 dark:bg-[#000000] dark:text-white">
      <Navbar />
      <main className="container-narrow pt-24 pb-20">
        <Link
          to="/"
          className="button-sm inline-flex items-center gap-2 rounded-xl border border-surface-200 bg-white px-3 py-2 text-surface-700 transition-colors duration-300 hover:bg-surface-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600 dark:border-[#313131] dark:bg-[#181818] dark:text-surface-200"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Back to home
        </Link>

        <div className="mt-8 max-w-[680px] space-y-6">
          <h1 className="heading-2 text-surface-900 dark:text-white">Privacy policy</h1>
          <p className="body-3 text-surface-600 dark:text-surface-300">
            SkillSwap collects only the profile details, teaching skills, learning goals, session records,
            and messages required to connect fellow students for academic skill exchanges.
          </p>

          <section className="rounded-2xl border border-surface-200 bg-surface-50 p-6 dark:border-[#272727] dark:bg-[#181818]">
            <h2 className="title-2 text-surface-900 dark:text-white">Information we store</h2>
            <p className="body-6 mt-2 text-surface-600 dark:text-surface-300">
              Your account email stays private and is never displayed on public student directory cards.
              Email notifications can be paused or enabled again at any time from your account Settings page.
            </p>
          </section>

          <section className="rounded-2xl border border-surface-200 bg-surface-50 p-6 dark:border-[#272727] dark:bg-[#181818]">
            <h2 className="title-2 text-surface-900 dark:text-white">Video sessions and AI suggestions</h2>
            <p className="body-6 mt-2 text-surface-600 dark:text-surface-300">
              Online video calls run through Jitsi Meet room links shared strictly with session participants.
              Skill suggestion requests send only your listed skills, goals, and academic department to generate recommendations.
            </p>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
