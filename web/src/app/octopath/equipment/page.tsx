import type { Metadata } from 'next';
import { SiteHeader } from '@/components/SiteHeader';
import { OctopathEquipmentExplorer } from '@/components/octopath/OctopathEquipmentExplorer';
import {
  buildOctopathItemCrossLinks,
  getOctopathEquipment,
  getOctopathNpcs,
  getOctopathShops,
} from '@/lib/octopath-data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Equipment Armory — Octopath Traveler 0',
  description: '610 weapons, headgear, armor, shields, and accessories in Octopath Traveler 0 with Shop and NPC cross-links.',
};

export default async function OctopathEquipmentPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const [items, shops, npcs, params] = await Promise.all([
    getOctopathEquipment(),
    getOctopathShops(),
    getOctopathNpcs(),
    searchParams,
  ]);
  const crossLinks = buildOctopathItemCrossLinks(items, shops, npcs);

  return (
    <>
      <SiteHeader active="octopath-equipment" />
      <main id="main-content" className="site-wrapper">
        <section className="page-hero">
          <img
            src="/assets/octopath/ui/nav-equipment.svg"
            alt=""
            className="hero-emblem"
            width={56}
            height={56}
            aria-hidden="true"
          />
          <div className="hero-kicker">Octopath Traveler 0 // Weapons &amp; Armor</div>
          <h1 className="hero-title">Equipment Armory</h1>
          <p className="hero-lead">
            Compare all {items.length} pieces of gear by stats and follow live Town Shop &amp; NPC drop cross-links.
          </p>
        </section>

        <OctopathEquipmentExplorer
          items={items}
          crossLinks={crossLinks}
          initialQuery={params.q ?? ''}
        />
      </main>
    </>
  );
}
