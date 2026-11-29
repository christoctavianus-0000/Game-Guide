import type { Metadata } from 'next';
import { QuestsExplorer } from '@/components/QuestsExplorer';
import { SiteHeader } from '@/components/SiteHeader';
import { getBd2Quests } from '@/lib/codex-data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Side Quests Journal — Bravely Default II',
  description: 'Track all 69 Excillant side quests across Prologue through Chapter 6 with cloud progress sync.',
};

export default async function Bd2QuestsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const [quests, params] = await Promise.all([getBd2Quests(), searchParams]);

  return (
    <>
      <SiteHeader active="bd2-quests" />
      <main id="main-content" className="site-wrapper">
        <section className="page-hero">
          <img
            src="/assets/bd2/ui/nav-quests.svg"
            alt=""
            className="hero-emblem"
            width={56}
            height={56}
            aria-hidden="true"
          />
          <div className="hero-kicker">Bravely Default II // Subquest Tracker</div>
          <h1 className="hero-title">Excillant Side Quests</h1>
          <p className="hero-lead">
            Track all {quests.length} quests from Prologue to Chapter 6. Signed-in accounts sync completion progress directly to Neon PostgreSQL.
          </p>
        </section>

        <QuestsExplorer quests={quests} initialQuery={params.q ?? ''} />
      </main>
    </>
  );
}
