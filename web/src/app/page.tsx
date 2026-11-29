import Link from 'next/link';
import { SiteHeader } from '@/components/SiteHeader';
import { getBd2Stats } from '@/lib/codex-data';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const stats = await getBd2Stats();
  const bd2Total =
    stats.jobs +
    stats.abilities +
    stats.equipment +
    stats.enemies +
    stats.quests +
    stats.shops +
    stats.bndCards;

  return (
    <>
      <SiteHeader active="home" />
      <main id="main-content" className="site-wrapper">
        <section className="page-hero">
          <div className="hero-kicker">Full-Stack Codex Platform</div>
          <h1 className="hero-title">Many Worlds. One Server-Backed Archive.</h1>
          <p className="hero-lead">
            Hybrid Next.js App Router + PostgreSQL codex architecture with clean SEO routes,
            server-side search, and portable self-hosted Better Auth.
          </p>
          <div className="stats-bar">
            <span className="stat-chip">
              Data Source: <strong>{stats.source === 'postgres' ? 'PostgreSQL (Neon)' : 'JSON Fallback'}</strong>
            </span>
            <span className="stat-chip">
              BD2 Indexed Entities: <strong>{bd2Total.toLocaleString()}</strong>
            </span>
          </div>
        </section>

        <section className="card-grid" aria-label="Game codexes">
          <Link href="/bd2" className="codex-card codex-card-interactive">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <img src="/assets/bd2/ui/bd2-crest.svg" alt="" width={36} height={36} aria-hidden="true" />
              <span className="role-badge">Phase 1 · Live Pilot</span>
            </div>
            <div>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem', marginBottom: '0.35rem' }}>
                Bravely Default II
              </h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
                {stats.jobs} Asterisk jobs, {stats.abilities} abilities, {stats.equipment} gear items,{' '}
                {stats.enemies} bestiary entries, {stats.quests} quests, {stats.shops} shops, and{' '}
                {stats.bndCards} B &apos;n&apos; D cards.
              </p>
            </div>
            <span className="btn-primary" style={{ alignSelf: 'flex-start', marginTop: 'auto' }}>
              Open BD2 Codex →
            </span>
          </Link>

          <article className="codex-card" aria-label="Octopath Traveler 0 migration status">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="role-badge" style={{ borderColor: 'var(--border-gold)', color: 'var(--gold)', background: 'var(--gold-soft)' }}>
                Phase 2 · Planned
              </span>
            </div>
            <div>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem', marginBottom: '0.35rem' }}>
                Octopath Traveler 0
              </h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
                Skills, equipment armory, 35 travelers &amp; jobs, bestiary, town shops, and NPCs — scheduled right after BD2 Phase 1 parity.
              </p>
            </div>
          </article>

          <article className="codex-card" aria-label="Digimon Card Battle migration status">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="role-badge" style={{ borderColor: 'var(--border-gold)', color: 'var(--gold)', background: 'var(--gold-soft)' }}>
                Phase 2 · Planned
              </span>
            </div>
            <div>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem', marginBottom: '0.35rem' }}>
                Digimon Card Battle
              </h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
                301 cards, 6×6 elemental fusion matrix, 19 special fusions, and shareable community decks.
              </p>
            </div>
          </article>
        </section>
      </main>
    </>
  );
}
