import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BuildVoteButton } from '@/components/BuildVoteButton';
import { CommentsSection } from '@/components/CommentsSection';
import { SiteHeader } from '@/components/SiteHeader';
import { getDigimonDeckById } from '@/lib/digimon-data';
import { getServerSession } from '@/lib/session';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const deck = await getDigimonDeckById(id, null);
  if (!deck) return { title: 'Deck Not Found' };
  return {
    title: `${deck.title} — Digimon Deck`,
    description:
      deck.description || `${deck.totalCards}-card Digimon Card Battle deck by ${deck.authorName}.`,
  };
}

export default async function DigimonDeckDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, session] = await Promise.all([params, getServerSession()]);
  const deck = await getDigimonDeckById(id, session?.user?.id ?? null);
  if (!deck) notFound();

  const levelCounts: Record<string, number> = { R: 0, 'R P': 0, C: 0, U: 0, A: 0, Option: 0 };
  const specCounts: Record<string, number> = {};
  for (const item of deck.entries) {
    levelCounts[item.level] = (levelCounts[item.level] ?? 0) + item.count;
    specCounts[item.specialty] = (specCounts[item.specialty] ?? 0) + item.count;
  }

  return (
    <>
      <SiteHeader active="digimon-decks" />
      <main id="main-content" className="site-wrapper">
        <div
          style={{
            marginBottom: '1.25rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.75rem',
          }}
        >
          <Link href="/digimon/decks" className="btn-ghost">
            ← All Community Decks
          </Link>
          <BuildVoteButton
            buildId={deck.id}
            initialCount={deck.upvotesCount}
            initialVoted={deck.viewerVoted}
          />
        </div>

        <section className="codex-card" style={{ marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
            <span
              className="role-badge"
              style={
                deck.totalCards === 30
                  ? undefined
                  : { borderColor: 'var(--border-gold)', color: 'var(--gold)', background: 'var(--gold-soft)' }
              }
            >
              {deck.totalCards}/30 {deck.totalCards === 30 ? 'Official Deck' : 'Draft / Combo'}
            </span>
            {deck.partner && (
              <span className="role-badge" style={{ textTransform: 'none' }}>
                Partner: {deck.partner}
              </span>
            )}
          </div>

          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(1.5rem, 3vw, 2.1rem)' }}>
            {deck.title}
          </h1>

          <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
            Published by <strong style={{ color: 'var(--crystal)' }}>{deck.authorName}</strong> ·{' '}
            {new Date(deck.createdAt).toLocaleDateString()}
          </p>

          {deck.description && (
            <p style={{ color: 'var(--text-secondary)', whiteSpace: 'pre-wrap' }}>{deck.description}</p>
          )}

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
            <span className="stat-chip">Rookie: <strong>{levelCounts.R + levelCounts['R P']}</strong></span>
            <span className="stat-chip">Champion: <strong>{levelCounts.C}</strong></span>
            <span className="stat-chip">Ultimate: <strong>{levelCounts.U}</strong></span>
            <span className="stat-chip">Armor: <strong>{levelCounts.A}</strong></span>
            <span className="stat-chip">Option: <strong>{levelCounts.Option}</strong></span>
            {Object.entries(specCounts).map(([spec, count]) => (
              <span key={spec} className={`spec-badge spec-${spec.toLowerCase()}`}>
                {spec}: {count}
              </span>
            ))}
          </div>
        </section>

        <section className="card-grid" aria-label="Deck card list">
          {deck.entries.map((item) => (
            <Link
              key={item.slug}
              href={`/digimon/cards/${item.slug}`}
              className="codex-card codex-card-interactive"
              style={{ flexDirection: 'row', alignItems: 'center', gap: '0.85rem' }}
            >
              {item.imagePath && (
                <img
                  src={item.imagePath}
                  alt={item.name}
                  width={56}
                  height={70}
                  style={{ width: '56px', height: '70px', objectFit: 'cover', borderRadius: '7px' }}
                />
              )}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.4rem' }}>
                  <span className={`spec-badge spec-${item.specialty.toLowerCase()}`}>{item.specialty}</span>
                  <strong style={{ fontSize: '1.05rem', color: 'var(--gold)' }}>×{item.count}</strong>
                </div>
                <div style={{ fontWeight: 700, marginTop: '0.25rem' }}>{item.name}</div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  #{item.no} · Lv. {item.level}
                </div>
              </div>
            </Link>
          ))}
        </section>

        <CommentsSection targetType="build" targetId={deck.id} heading="Deck Discussion" />
      </main>
    </>
  );
}
