import type { Metadata } from 'next';
import { JobsExplorer } from '@/components/JobsExplorer';
import { SiteHeader } from '@/components/SiteHeader';
import { getBd2Jobs } from '@/lib/codex-data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Bravely Default II Jobs Codex',
  description:
    'All 24 Asterisk jobs of Bravely Default II with S–E weapon aptitudes, dual specialties, Asterisk holders, and Lv. 1–15 ability trees.',
};

export default async function Bd2JobsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const [jobs, params] = await Promise.all([getBd2Jobs(), searchParams]);

  return (
    <>
      <SiteHeader active="bd2-jobs" />
      <main id="main-content" className="site-wrapper">
        <section className="page-hero">
          <img
            src="/assets/bd2/ui/nav-jobs.svg"
            alt=""
            className="hero-emblem"
            width={56}
            height={56}
            aria-hidden="true"
          />
          <div className="hero-kicker">Bravely Default II // Asterisk Archive</div>
          <h1 className="hero-title">Asterisk Jobs of Excillant</h1>
          <p className="hero-lead">
            Explore all 24 jobs, weapon &amp; shield aptitude grades, dual specialties, and server-rendered ability progression routes.
          </p>
        </section>

        <JobsExplorer jobs={jobs} initialQuery={params.q ?? ''} />
      </main>
    </>
  );
}
