import Link from 'next/link';
import { SiteHeader } from '@/components/SiteHeader';
import { getBd2Stats } from '@/lib/codex-data';
import { getDigimonStats } from '@/lib/digimon-data';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [bd2Stats, digiStats] = await Promise.all([getBd2Stats(), getDigimonStats()]);
  const bd2Total =
    bd2Stats.jobs +
    bd2Stats.abilities +
    bd2Stats.equipment +
    bd2Stats.enemies +
    bd2Stats.quests +
    bd2Stats.shops +
    bd2Stats.bndCards;

  return (
    <>
      <SiteHeader active="home" />
      <main id="main-content" className="site-wrapper">
        <section className="page-hero">
          <div className="hero-kicker">Full-Stack Codex Platform</div>
          <h1 className="hero-title">Many Worlds. One Server-Backed Archive.</h1>
          <p className="hero-lead">
            Hybrid Next.js App Router + PostgreSQL codex architecture with clean SEO routes,
            per-game search, and portable self-hosted Better Auth.
          </p>
          <div className="stats-bar">
            <span className="stat-chip">
              Data Source: <strong>{bd2Stats.source === 'postgres' ? 'PostgreSQL (Neon)' : 'JSON Fallback'}</strong>
            </span>
            <span className="stat-chip">
              BD2 Entities: <strong>{bd2Total.toLocaleString()}</strong>
            </span>
            <span className="stat-chip">
              Digimon Cards: <strong>{digiStats.totalCards.toLocaleString()}</strong>
            </span>
          </div>
        </section>

        <section className="card-grid" aria-label="Game codexes">
          <Link href="/bd2" className="codex-card codex-card-interactive">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <img src="/assets/bd2/ui/bd2-crest.svg" alt="" width={36} height={36} aria-hidden="true" />
              <span className="role-badge">Phase 1 · Live</span>
            </div>
            <div>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem', marginBottom: '0.35rem' }}>
                Bravely Default II
              </h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
                {bd2Stats.jobs} Asterisk jobs, {bd2Stats.abilities} abilities, {bd2Stats.equipment} gear items,{' '}
                {bd2Stats.enemies} bestiary entries, {bd2Stats.quests} quests, {bd2Stats.shops} shops, and{' '}
                {bd2Stats.bndCards} B &apos;n&apos; D cards.
              </p>
            </div>
            <span className="btn-primary" style={{ alignSelf: 'flex-start', marginTop: 'auto' }}>
              Open BD2 Codex →
            </span>
          </Link>

          <Link href="/digimon" className="codex-card codex-card-interactive">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <img src="/assets/digimon/ui/digivice.svg" alt="" width={36} height={36} aria-hidden="true" />
              <span className="role-badge">Phase 2 · Live</span>
            </div>
            <div>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem', marginBottom: '0.35rem' }}>
                Digimon Card Battle
              </h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
                {digiStats.totalCards} cards, 6×6 elemental fusion matrix, {digiStats.specialFusions} special fusions,
                interactive PS1 simulator, and shareable 30-card community decks.
              </p>
            </div>
            <span className="btn-primary" style={{ alignSelf: 'flex-start', marginTop: 'auto' }}>
              Open Digimon Codex →
            </span>
          </Link>

          <article id="octopath" className="codex-card" aria-label="Octopath Traveler 0 migration status">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span
                className="role-badge"
                style={{ borderColor: 'var(--border-gold)', color: 'var(--gold)', background: 'var(--gold-soft)' }}
              >
                Phase 2 · Milestone 2
              </span>
            </div>
            <div>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem', marginBottom: '0.35rem' }}>
                Octopath Traveler 0
              </h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
                Skills, equipment armory, 35 travelers &amp; jobs, bestiary, town shops, and NPCs — coming next in Milestone 2.
              </p>
            </div>
          </article>
        </section>
      </main>
    </>
  );
}
