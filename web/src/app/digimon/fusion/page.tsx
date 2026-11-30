import type { Metadata } from 'next';
import { SiteHeader } from '@/components/SiteHeader';
import { DigimonFusionLab } from '@/components/digimon/DigimonFusionLab';
import { getDigimonCards, getDigimonFusionData } from '@/lib/digimon-data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Fusion Lab — Digimon Digital Card Battle',
  description:
    'Interactive PS1 Digimon Card Battle Fusion Simulator & Reverse Lookup covering the 6x6 color matrix, Never-a-Material rule, and all 19 Special Fusions.',
};

export default async function DigimonFusionPage({
  searchParams,
}: {
  searchParams: Promise<{ card?: string }>;
}) {
  const [cards, fusionData, params] = await Promise.all([
    getDigimonCards(),
    getDigimonFusionData(),
    searchParams,
  ]);

  return (
    <>
      <SiteHeader active="digimon-fusion" />
      <main id="main-content" className="site-wrapper">
        <section className="page-hero">
          <img
            src="/assets/digimon/ui/nav-fusion.svg"
            alt=""
            className="hero-emblem"
            width={56}
            height={56}
            aria-hidden="true"
          />
          <div className="hero-kicker">Digimon Card Battle // PS1 Fusion Rules</div>
          <h1 className="hero-title">Digimon Fusion Simulator &amp; Codex</h1>
          <p className="hero-lead">
            Exact PS1 fusion rules: 6×6 elemental matrix, material sum fallback, Never-a-Material protection, and all 19 Special Fusions.
          </p>
        </section>

        <DigimonFusionLab
          cards={cards}
          fusionData={fusionData}
          initialCardQuery={params.card ?? ''}
        />
      </main>
    </>
  );
}
