'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { BuildVoteButton } from '@/components/BuildVoteButton';
import { SearchInput } from '@/components/SearchInput';
import { authClient } from '@/lib/auth-client';
import type { DigimonDeckEntry, PublicDigimonDeckView } from '@/lib/digimon-data';
import type { DigimonCardRecord } from '@/lib/digimon-fusion';

export function DigimonDecksHub({
  initialDecks,
  cards,
}: {
  initialDecks: PublicDigimonDeckView[];
  cards: DigimonCardRecord[];
}) {
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const [decks, setDecks] = useState(initialDecks);
  const [title, setTitle] = useState('');
  const [partner, setPartner] = useState('');
  const [description, setDescription] = useState('');
  const [cardSearch, setCardSearch] = useState('');
  const [specFilter, setSpecFilter] = useState('all');
  const [entries, setEntries] = useState<DigimonDeckEntry[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const totalCards = useMemo(
    () => entries.reduce((sum, e) => sum + e.count, 0),
    [entries]
  );

  const curveStats = useMemo(() => {
    const byLevel: Record<string, number> = { R: 0, 'R P': 0, C: 0, U: 0, A: 0, Option: 0 };
    const bySpec: Record<string, number> = {};
    for (const e of entries) {
      byLevel[e.level] = (byLevel[e.level] ?? 0) + e.count;
      bySpec[e.specialty] = (bySpec[e.specialty] ?? 0) + e.count;
    }
    return { byLevel, bySpec };
  }, [entries]);

  const pickerCards = useMemo(() => {
    const q = cardSearch.trim().toLowerCase();
    return cards
      .filter((c) => {
        if (specFilter !== 'all' && c.specialty !== specFilter) return false;
        if (!q) return true;
        return `${c.no} ${c.name} ${c.level} ${c.specialty}`.toLowerCase().includes(q);
      })
      .slice(0, 36);
  }, [cards, cardSearch, specFilter]);

  function addCopy(card: DigimonCardRecord) {
    setError(null);
    setEntries((prev) => {
      const currentTotal = prev.reduce((s, item) => s + item.count, 0);
      if (currentTotal >= 30) {
        setError('Deck already has 30 cards (maximum official PS1 deck size).');
        return prev;
      }
      const existing = prev.find((p) => p.slug === card.slug);
      if (existing) {
        if (existing.count >= 4) {
          setError(`Maximum 4 copies allowed for ${card.name}.`);
          return prev;
        }
        return prev.map((p) => (p.slug === card.slug ? { ...p, count: p.count + 1 } : p));
      }
      return [
        ...prev,
        {
          slug: card.slug,
          no: card.no,
          name: card.name,
          specialty: card.specialty,
          level: card.level,
          imagePath: card.imagePath,
          count: 1,
        },
      ];
    });
  }

  function removeCopy(slug: string) {
    setError(null);
    setEntries((prev) =>
      prev
        .map((p) => (p.slug === slug ? { ...p, count: p.count - 1 } : p))
        .filter((p) => p.count > 0)
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (entries.length === 0) {
      setError('Add at least 1 card before publishing your deck.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/decks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          partner: partner || undefined,
          description,
          entries,
        }),
      });
      const payload = (await res.json()) as { id?: string; error?: string };
      if (!res.ok || !payload.id) {
        setError(payload.error || 'Could not publish deck.');
        return;
      }

      const listRes = await fetch('/api/decks');
      if (listRes.ok) {
        const listPayload = (await listRes.json()) as { decks?: PublicDigimonDeckView[] };
        if (listPayload.decks) setDecks(listPayload.decks);
      }

      setTitle('');
      setPartner('');
      setDescription('');
      setEntries([]);
      router.push(`/digimon/decks/${payload.id}`);
    } catch {
      setError('Network error while publishing deck.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      <section className="codex-card" aria-label="Publish a Digimon deck">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem' }}>
            30-Card Battle Deck Builder
          </h2>
          <span
            className="role-badge"
            style={
              totalCards === 30
                ? undefined
                : { borderColor: 'var(--border-gold)', color: 'var(--gold)', background: 'var(--gold-soft)' }
            }
          >
            {totalCards}/30 Cards · {totalCards === 30 ? '30/30 Official' : 'Draft / Combo'}
          </span>
        </div>

        {!session?.user ? (
          <div
            style={{
              padding: '0.9rem 1rem',
              borderRadius: '10px',
              background: 'var(--bg-surface-elevated)',
              border: '1px solid var(--border-subtle)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.75rem',
            }}
          >
            <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              Sign in to build, publish, and share 30-card Digimon decks backed by Neon PostgreSQL.
            </span>
            <Link href="/auth?next=/digimon/decks" className="btn-primary">
              Sign In to Build Deck
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem' }}>
              <input
                type="text"
                required
                minLength={3}
                maxLength={100}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Deck title (e.g. Imperialdramon Fire/Ice Rush)"
                className="search-input"
                style={{ paddingLeft: '0.9rem' }}
                aria-label="Deck title"
              />
              <input
                type="text"
                maxLength={80}
                value={partner}
                onChange={(e) => setPartner(e.target.value)}
                placeholder="Partner card (optional, e.g. Veemon)"
                className="search-input"
                style={{ paddingLeft: '0.9rem' }}
                aria-label="Partner card"
              />
            </div>

            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={1000}
              rows={2}
              placeholder="Strategy notes, DP ramp plan, or fusion combos..."
              className="search-input"
              style={{ paddingLeft: '0.9rem', resize: 'vertical', minHeight: '64px' }}
              aria-label="Deck strategy description"
            />

            {/* Selected Deck Roster + Curve */}
            <div
              style={{
                padding: '0.9rem',
                borderRadius: '10px',
                background: 'var(--bg-surface-elevated)',
                border: '1px solid var(--border-subtle)',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.65rem',
              }}
            >
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', alignItems: 'center', fontSize: '0.8rem' }}>
                <span className="stat-chip">Total: <strong>{totalCards}/30</strong></span>
                <span className="stat-chip">Rookie (R/RP): <strong>{curveStats.byLevel.R + curveStats.byLevel['R P']}</strong></span>
                <span className="stat-chip">Champion (C): <strong>{curveStats.byLevel.C}</strong></span>
                <span className="stat-chip">Ultimate (U): <strong>{curveStats.byLevel.U}</strong></span>
                <span className="stat-chip">Armor (A): <strong>{curveStats.byLevel.A}</strong></span>
                <span className="stat-chip">Option: <strong>{curveStats.byLevel.Option}</strong></span>
              </div>

              {totalCards > 0 && totalCards < 30 && (
                <p style={{ fontSize: '0.8rem', color: 'var(--gold)' }}>
                  Heads up: Official PS1 battle decks require 30 cards — publishing now will label this deck as a Draft / Combo list ({totalCards}/30).
                </p>
              )}

              {entries.length === 0 ? (
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  Pick cards below to add copies to your deck (max 4 copies per card, 30 cards total).
                </p>
              ) : (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                  {entries.map((item) => (
                    <div
                      key={item.slug}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.45rem',
                        padding: '0.32rem 0.55rem',
                        borderRadius: '8px',
                        background: 'var(--bg-surface)',
                        border: '1px solid var(--border-card)',
                        fontSize: '0.82rem',
                      }}
                    >
                      <span className={`spec-badge spec-${item.specialty.toLowerCase()}`}>{item.specialty}</span>
                      <span>
                        <strong>{item.name}</strong> ×{item.count}
                      </span>
                      <button
                        type="button"
                        className="btn-ghost"
                        style={{ padding: '0.1rem 0.42rem', fontSize: '0.78rem' }}
                        onClick={() => removeCopy(item.slug)}
                        aria-label={`Remove copy of ${item.name}`}
                      >
                        −
                      </button>
                      <button
                        type="button"
                        className="btn-ghost"
                        style={{ padding: '0.1rem 0.42rem', fontSize: '0.78rem' }}
                        onClick={() => {
                          const found = cards.find((c) => c.slug === item.slug);
                          if (found) addCopy(found);
                        }}
                        aria-label={`Add copy of ${item.name}`}
                      >
                        +
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Card Picker */}
            <div>
              <div style={{ display: 'grid', gridTemplateColumns: 'minmax(200px, 1fr) auto', gap: '0.75rem', alignItems: 'center', marginBottom: '0.65rem' }}>
                <SearchInput
                  value={cardSearch}
                  onChange={setCardSearch}
                  placeholder="Search cards to add (shows top 36 matches)..."
                  ariaLabel="Search cards for deck builder"
                />
                <div className="filter-pills">
                  {['all', 'Fire', 'Ice', 'Nature', 'Darkness', 'Rare', 'Option'].map((sp) => (
                    <button
                      key={sp}
                      type="button"
                      className={`filter-pill ${specFilter === sp ? 'active' : ''}`}
                      onClick={() => setSpecFilter(sp)}
                    >
                      {sp === 'all' ? 'All' : sp}
                    </button>
                  ))}
                </div>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
                  gap: '0.55rem',
                  maxHeight: '280px',
                  overflowY: 'auto',
                  padding: '0.25rem',
                }}
              >
                {pickerCards.map((c) => {
                  const inDeck = entries.find((e) => e.slug === c.slug)?.count ?? 0;
                  return (
                    <button
                      key={c.slug}
                      type="button"
                      onClick={() => addCopy(c)}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '0.5rem',
                        padding: '0.45rem 0.65rem',
                        borderRadius: '8px',
                        border: '1px solid var(--border-card)',
                        background: 'var(--bg-surface-elevated)',
                        color: 'var(--text-primary)',
                        textAlign: 'left',
                        cursor: 'pointer',
                      }}
                    >
                      <span style={{ fontSize: '0.82rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        <strong>#{c.no}</strong> {c.name}{' '}
                        <span style={{ color: 'var(--text-muted)' }}>({c.level})</span>
                      </span>
                      <span className={`spec-badge spec-${c.specialty.toLowerCase()}`}>
                        {inDeck > 0 ? `${inDeck}/4` : '+ Add'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {error && <p style={{ color: 'var(--red)', fontSize: '0.88rem' }}>{error}</p>}

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="submit" className="btn-primary" disabled={submitting}>
                {submitting ? 'Publishing Deck...' : 'Publish Community Deck'}
              </button>
            </div>
          </form>
        )}
      </section>

      <section aria-label="Published community decks">
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.35rem', marginBottom: '1rem' }}>
          Public Community Decks ({decks.length})
        </h2>

        {decks.length === 0 ? (
          <div className="codex-card">
            <p style={{ color: 'var(--text-muted)' }}>No Digimon decks published yet. Be the first tamer to share a 30-card list!</p>
          </div>
        ) : (
          <div className="card-grid">
            {decks.map((deck) => (
              <article key={deck.id} className="codex-card codex-card-interactive">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                  <div>
                    <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.15rem' }}>
                      <Link href={`/digimon/decks/${deck.id}`} style={{ color: 'var(--crystal)' }}>
                        {deck.title}
                      </Link>
                    </h3>
                    <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      by <strong>{deck.authorName}</strong> · {new Date(deck.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <BuildVoteButton
                    buildId={deck.id}
                    initialCount={deck.upvotesCount}
                    initialVoted={deck.viewerVoted}
                  />
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                  <span
                    className="role-badge"
                    style={
                      deck.totalCards === 30
                        ? undefined
                        : { borderColor: 'var(--border-gold)', color: 'var(--gold)', background: 'var(--gold-soft)' }
                    }
                  >
                    {deck.totalCards}/30 {deck.totalCards === 30 ? 'Official' : 'Draft'}
                  </span>
                  {deck.partner && (
                    <span className="role-badge" style={{ textTransform: 'none' }}>
                      Partner: {deck.partner}
                    </span>
                  )}
                </div>

                {deck.description && (
                  <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>{deck.description}</p>
                )}

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                  {deck.entries.slice(0, 6).map((item) => (
                    <span
                      key={item.slug}
                      style={{
                        fontSize: '0.76rem',
                        padding: '0.18rem 0.45rem',
                        borderRadius: '6px',
                        background: 'var(--bg-surface-elevated)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      {item.count}× {item.name}
                    </span>
                  ))}
                  {deck.entries.length > 6 && (
                    <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                      +{deck.entries.length - 6} more
                    </span>
                  )}
                </div>

                <Link href={`/digimon/decks/${deck.id}`} className="btn-ghost" style={{ marginTop: 'auto', alignSelf: 'flex-start' }}>
                  Inspect Full Deck &amp; Comments →
                </Link>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
