import type { Metadata } from 'next';
import { SiteHeader } from '@/components/SiteHeader';
import { OctopathShopsExplorer } from '@/components/octopath/OctopathShopsExplorer';
import {
  buildOctopathItemCrossLinks,
  getOctopathEquipment,
  getOctopathNpcs,
  getOctopathShops,
} from '@/lib/octopath-data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Town Shops — Octopath Traveler 0',
  description: 'All 22 regional shops and Wishvale Trading Post in Octopath Traveler 0 with pricing and Equipment/NPC cross-links.',
};

export default async function OctopathShopsPage({
  searchParams,
}: {
  searchParams: Promise<{ town?: string; q?: string }>;
}) {
  const [shops, equipment, npcs, params] = await Promise.all([
    getOctopathShops(),
    getOctopathEquipment(),
    getOctopathNpcs(),
    searchParams,
  ]);
  const crossLinks = buildOctopathItemCrossLinks(equipment, shops, npcs);

  return (
    <>
      <SiteHeader active="octopath-shops" />
      <main id="main-content" className="site-wrapper">
        <section className="page-hero">
          <img
            src="/assets/octopath/ui/nav-shops.svg"
            alt=""
            className="hero-emblem"
            width={56}
            height={56}
            aria-hidden="true"
          />
          <div className="hero-kicker">Octopath Traveler 0 // Town Merchants</div>
          <h1 className="hero-title">Orsterra &amp; Wishvale Shops</h1>
          <p className="hero-lead">
            Compare inventories across {shops.length} markets with cross-links straight into the Equipment Armory and Townspeople Codex.
          </p>
        </section>

        <OctopathShopsExplorer
          shops={shops}
          crossLinks={crossLinks}
          initialTown={params.town ?? 'all'}
          initialQuery={params.q ?? ''}
        />
      </main>
    </>
  );
}
