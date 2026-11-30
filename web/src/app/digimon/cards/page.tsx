import type { Metadata } from 'next';
import { SiteHeader } from '@/components/SiteHeader';
import { DigimonCardsExplorer } from '@/components/digimon/DigimonCardsExplorer';
import { getDigimonCards } from '@/lib/digimon-data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: '301 Card Codex — Digimon Digital Card Battle',
  description:
    'Browse all 301 Digimon and Option cards with Specialty, Level, HP/DP/+P stats, attack effects, fusion values, and synced bookmarks.',
};

export default async function DigimonCardsPage({
  searchParams,
}: {
  searchParams: Promise<{ specialty?: string; q?: string }>;
}) {
  const [cards, params] = await Promise.all([getDigimonCards(), searchParams]);

  return (
    <>
      <SiteHeader active="digimon-cards" />
      <main id="main-content" className="site-wrapper">
        <section className="page-hero">
          <img
            src="/assets/digimon/ui/nav-cards.svg"
            alt=""
            className="hero-emblem"
            width={56}
            height={56}
            aria-hidden="true"
          />
          <div className="hero-kicker">Digimon Card Battle // Archive</div>
          <h1 className="hero-title">301 Playable Card Codex</h1>
          <p className="hero-lead">
            Inspect stats, battle attacks, support skills, and fusion Material/Result values across every Fire, Ice, Nature, Darkness, Rare, and Option card.
          </p>
        </section>

        <DigimonCardsExplorer
          cards={cards}
          initialSpecialty={params.specialty ?? 'all'}
          initialQuery={params.q ?? ''}
        />
      </main>
    </>
  );
}
