import type { Metadata } from 'next';
import { AbilitiesExplorer } from '@/components/AbilitiesExplorer';
import { SiteHeader } from '@/components/SiteHeader';
import { getBd2Abilities } from '@/lib/codex-data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Abilities Codex — Bravely Default II',
  description: 'All 360 Command and Passive Support abilities across the 24 Asterisk jobs in Bravely Default II.',
};

export default async function Bd2AbilitiesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const [abilities, params] = await Promise.all([getBd2Abilities(), searchParams]);

  return (
    <>
      <SiteHeader active="bd2-abilities" />
      <main id="main-content" className="site-wrapper">
        <section className="page-hero">
          <img
            src="/assets/bd2/ui/nav-abilities.svg"
            alt=""
            className="hero-emblem"
            width={56}
            height={56}
            aria-hidden="true"
          />
          <div className="hero-kicker">Bravely Default II // Skill Database</div>
          <h1 className="hero-title">Abilities &amp; Passives</h1>
          <p className="hero-lead">
            Filter all {abilities.length} Command skills and Support passives by job, type, MP/BP cost, or effect.
          </p>
        </section>

        <AbilitiesExplorer abilities={abilities} initialQuery={params.q ?? ''} />
      </main>
    </>
  );
}
