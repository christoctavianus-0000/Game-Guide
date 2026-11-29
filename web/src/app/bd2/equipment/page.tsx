import type { Metadata } from 'next';
import { EquipmentExplorer } from '@/components/EquipmentExplorer';
import { SiteHeader } from '@/components/SiteHeader';
import { getBd2Equipment } from '@/lib/codex-data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Equipment Codex — Bravely Default II',
  description: 'Weapons, shields, headwear, armor, and accessories across Excillant with stats, weights, and sources.',
};

export default async function Bd2EquipmentPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const [items, params] = await Promise.all([getBd2Equipment(), searchParams]);

  return (
    <>
      <SiteHeader active="bd2-equipment" />
      <main id="main-content" className="site-wrapper">
        <section className="page-hero">
          <img
            src="/assets/bd2/ui/nav-equipment.svg"
            alt=""
            className="hero-emblem"
            width={56}
            height={56}
            aria-hidden="true"
          />
          <div className="hero-kicker">Bravely Default II // Armory &amp; Relics</div>
          <h1 className="hero-title">Equipment Codex</h1>
          <p className="hero-lead">
            Browse all {items.length} Weapons, Shields, Headwear, Armor, and Accessories with stat sorting and weapon subtypes.
          </p>
        </section>

        <EquipmentExplorer items={items} initialQuery={params.q ?? ''} />
      </main>
    </>
  );
}
