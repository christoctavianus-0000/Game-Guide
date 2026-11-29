import type { Metadata } from 'next';
import { BuildsHub } from '@/components/BuildsHub';
import { SiteHeader } from '@/components/SiteHeader';
import { getBd2Abilities, getBd2Jobs, getPublicBd2Builds } from '@/lib/codex-data';
import { getServerSession } from '@/lib/session';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Community Party Builds — Bravely Default II',
  description: 'Browse, publish, upvote, and discuss 4-character Bravely Default II party builds.',
};

export default async function Bd2BuildsPage() {
  const session = await getServerSession();
  const [builds, jobs, abilities] = await Promise.all([
    getPublicBd2Builds(session?.user?.id ?? null),
    getBd2Jobs(),
    getBd2Abilities(),
  ]);

  const supportAbilities = abilities.filter((a) => a.type === 'Support');

  return (
    <>
      <SiteHeader active="bd2-builds" />
      <main id="main-content" className="site-wrapper">
        <section className="page-hero">
          <img
            src="/assets/bd2/ui/bd2-crest.svg"
            alt=""
            className="hero-emblem"
            width={56}
            height={56}
            aria-hidden="true"
          />
          <div className="hero-kicker">Bravely Default II // Community v1</div>
          <h1 className="hero-title">Party Builds &amp; Synergies</h1>
          <p className="hero-lead">
            Share 4-character party setups for Seth, Gloria, Elvis, and Adelle with Neon-persisted upvotes and discussions.
          </p>
        </section>

        <BuildsHub initialBuilds={builds} jobs={jobs} supportAbilities={supportAbilities} />
      </main>
    </>
  );
}
