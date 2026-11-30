import type { Metadata } from 'next';
import Link from 'next/link';
import { SiteHeader } from '@/components/SiteHeader';
import { DigimonQuickSearch } from '@/components/digimon/DigimonQuickSearch';
import { getDigimonStats } from '@/lib/digimon-data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Digimon Digital Card Battle Hub',
  description:
    '301 playable Digimon & Option cards, exact PS1 fusion simulator & reverse recipe lookup, and shareable 30-card community decks.',
};

const SPECIALTY_ORDER = ['Fire', 'Ice', 'Nature', 'Darkness', 'Rare', 'Option'] as const;

export default async function DigimonHubPage() {
  const stats = await getDigimonStats();

  return (
    <>
      <SiteHeader active="digimon" />
      <main id="main-content" className="site-wrapper">
        <section className="page-hero">
          <img
            src="/assets/digimon/ui/digivice.svg"
            alt=""
            className="hero-emblem"
            width={56}
            height={56}
            aria-hidden="true"
          />
          <div className="hero-kicker">Digimon Digital Card Battle // PS1 Archive</div>
          <h1 className="hero-title">Digimon Card &amp; Fusion Codex</h1>
          <p className="hero-lead">
            Explore all {stats.totalCards} cards with server-backed search, compute exact PS1 fusion recipes,
            and publish 30-card decks synced with Neon PostgreSQL.
          </p>

          <div className="stats-bar">
            {SPECIALTY_ORDER.map((spec) => (
              <Link
                key={spec}
                href={`/digimon/cards?specialty=${encodeURIComponent(spec)}`}
                className="stat-chip"
              >
                {spec}: <strong>{stats.bySpecialty[spec] ?? 0}</strong>
              </Link>
            ))}
            <span className="stat-chip">
              Special Fusions: <strong>{stats.specialFusions}</strong>
            </span>
          </div>
        </section>

        <DigimonQuickSearch />

        <section className="card-grid" aria-label="Digimon codex sections">
          <Link href="/digimon/cards" className="codex-card codex-card-interactive">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <img src="/assets/digimon/ui/nav-cards.svg" alt="" width={34} height={34} aria-hidden="true" />
              <span className="role-badge">{stats.totalCards} Cards</span>
            </div>
            <div>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.22rem', marginBottom: '0.3rem' }}>
                Complete Card Codex
              </h2>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                Filter by Specialty, Level, HP, DP, +P, attacks, and Material/Result values — plus cross-device bookmarks.
              </p>
            </div>
          </Link>

          <Link href="/digimon/fusion" className="codex-card codex-card-interactive">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <img src="/assets/digimon/ui/nav-fusion.svg" alt="" width={34} height={34} aria-hidden="true" />
              <span className="role-badge" style={{ borderColor: 'var(--border-gold)', color: 'var(--gold)', background: 'var(--gold-soft)' }}>
                PS1 Engine
              </span>
            </div>
            <div>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.22rem', marginBottom: '0.3rem' }}>
                Interactive Fusion Lab
              </h2>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                Simulate Card 1 + Card 2 forward fusions, reverse-search all combinations for any target card, and inspect all {stats.specialFusions} Special Fusions.
              </p>
            </div>
          </Link>

          <Link href="/digimon/decks" className="codex-card codex-card-interactive">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <img src="/assets/digimon/ui/spec-partner.svg" alt="" width={34} height={34} aria-hidden="true" />
              <span className="role-badge">Community Decks</span>
            </div>
            <div>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.22rem', marginBottom: '0.3rem' }}>
                30-Card Deck Builder
              </h2>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                Build legal 30-card Battle Decks (max 4 copies per card) with level curves, upvotes, and OAuth discussion threads.
              </p>
            </div>
          </Link>
        </section>
      </main>
    </>
  );
}
