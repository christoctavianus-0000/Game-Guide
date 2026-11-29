import type { Metadata } from 'next';
import { BndExplorer } from '@/components/BndExplorer';
import { SiteHeader } from '@/components/SiteHeader';
import { getBd2BndCards } from '@/lib/codex-data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: "B 'n' D Card Codex — Bravely Default II",
  description: "All 105 Bind and Divide cards in Bravely Default II with official artwork, star tiers, and rules.",
};

export default async function Bd2BndPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const [cards, params] = await Promise.all([getBd2BndCards(), searchParams]);

  return (
    <>
      <SiteHeader active="bd2-bnd" />
      <main id="main-content" className="site-wrapper">
        <section className="page-hero">
          <img
            src="/assets/bd2/ui/nav-bnd.svg"
            alt=""
            className="hero-emblem"
            width={56}
            height={56}
            aria-hidden="true"
          />
          <div className="hero-kicker">Bravely Default II // Bind &amp; Divide</div>
          <h1 className="hero-title">B &apos;n&apos; D Card Codex</h1>
          <p className="hero-lead">
            Explore all {cards.length} Monster, Job, and Character cards with official card artwork and in-card effects.
          </p>
        </section>

        <BndExplorer cards={cards} initialQuery={params.q ?? ''} />
      </main>
    </>
  );
}
