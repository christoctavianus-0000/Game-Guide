import type { Metadata } from 'next';
import { SiteHeader } from '@/components/SiteHeader';
import { OctopathNpcsExplorer } from '@/components/octopath/OctopathNpcsExplorer';
import {
  buildOctopathItemCrossLinks,
  getOctopathEquipment,
  getOctopathNpcs,
  getOctopathShops,
} from '@/lib/octopath-data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Townspeople / NPCs — Octopath Traveler 0',
  description: 'All 741 townspeople in Octopath Traveler 0 with Fame/Power/Wealth path actions, helper skills, and Equipment/Shop cross-links.',
};

export default async function OctopathNpcsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const [npcs, equipment, shops, params] = await Promise.all([
    getOctopathNpcs(),
    getOctopathEquipment(),
    getOctopathShops(),
    searchParams,
  ]);
  const crossLinks = buildOctopathItemCrossLinks(equipment, shops, npcs);

  return (
    <>
      <SiteHeader active="octopath-npcs" />
      <main id="main-content" className="site-wrapper">
        <section className="page-hero">
          <img
            src="/assets/octopath/ui/nav-npcs.svg"
            alt=""
            className="hero-emblem"
            width={56}
            height={56}
            aria-hidden="true"
          />
          <div className="hero-kicker">Octopath Traveler 0 // Path Actions</div>
          <h1 className="hero-title">Townspeople &amp; Helper NPCs</h1>
          <p className="hero-lead">
            Browse {npcs.length} Fame, Power, and Wealth NPCs with Inquire perks, Recruit facilities, and cross-linked item badges.
          </p>
        </section>

        <OctopathNpcsExplorer npcs={npcs} crossLinks={crossLinks} initialQuery={params.q ?? ''} />
      </main>
    </>
  );
}
