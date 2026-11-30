import type { Metadata } from 'next';
import { SiteHeader } from '@/components/SiteHeader';
import { OctopathEnemiesExplorer } from '@/components/octopath/OctopathEnemiesExplorer';
import { getOctopathEnemies } from '@/lib/octopath-data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Bestiary — Octopath Traveler 0',
  description: 'All 760 Regular, Boss, Elite, Rare, Arena, and Sidequest enemies in Octopath Traveler 0 with Shield points and weaknesses.',
};

export default async function OctopathEnemiesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const [enemies, params] = await Promise.all([getOctopathEnemies(), searchParams]);

  return (
    <>
      <SiteHeader active="octopath-enemies" />
      <main id="main-content" className="site-wrapper">
        <section className="page-hero">
          <img
            src="/assets/octopath/ui/nav-enemies.svg"
            alt=""
            className="hero-emblem"
            width={56}
            height={56}
            aria-hidden="true"
          />
          <div className="hero-kicker">Octopath Traveler 0 // Bestiary</div>
          <h1 className="hero-title">Foes of Orsterra</h1>
          <p className="hero-lead">
            Inspect all {enemies.length} enemies with Shield counts, weaknesses, stats, steals, and drops.
          </p>
        </section>

        <OctopathEnemiesExplorer enemies={enemies} initialQuery={params.q ?? ''} />
      </main>
    </>
  );
}
