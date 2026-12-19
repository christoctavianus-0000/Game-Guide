import type { Metadata } from 'next';
import { ShopsExplorer } from '@/components/ShopsExplorer';
import { SiteHeader } from '@/components/SiteHeader';
import { getBd2Shops } from '@/lib/codex-data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Town Shops Codex — Bravely Default II',
  description: 'Inventories and pg prices across all 7 town markets in Excillant, cross-linked to the Equipment Codex.',
};

export default async function Bd2ShopsPage({
  searchParams,
}: {
  searchParams: Promise<{ town?: string; q?: string }>;
}) {
  const [shops, params] = await Promise.all([getBd2Shops(), searchParams]);

  return (
    <>
      <SiteHeader active="bd2-shops" />
      <main id="main-content" className="site-wrapper">
        <section className="page-hero">
          <img
            src="/assets/bd2/ui/nav-shops.svg"
            alt=""
            className="hero-emblem"
            width={56}
            height={56}
            aria-hidden="true"
          />
          <div className="hero-kicker">Bravely Default II // Merchants</div>
          <h1 className="hero-title">Excillant Town Shops</h1>
          <p className="hero-lead">
            Inspect inventories across all {shops.length} nations and jump directly to matching weapons or armor.
          </p>
        </section>

        <ShopsExplorer shops={shops} initialTown={params.town ?? ''} initialQuery={params.q ?? ''} />
      </main>
    </>
  );
}
