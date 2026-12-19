'use client';

import { useMemo, useState } from 'react';
import { BookmarkButton } from '@/components/BookmarkButton';
import { useBookmarks } from '@/components/BookmarksProvider';
import { SearchInput } from '@/components/SearchInput';
import type { Bd2BndCardRecord, Bd2BndOpponentRecord } from '@/lib/codex-data';

const CARD_CLASSES = ['all', 'Monster', 'Job', 'Character'] as const;

export function BndExplorer({
  cards,
  opponents = [],
  initialQuery = '',
}: {
  cards: Bd2BndCardRecord[];
  opponents?: Bd2BndOpponentRecord[];
  initialQuery?: string;
}) {
  const { isBookmarked, countByPrefix } = useBookmarks();
  const [search, setSearch] = useState(initialQuery);
  const [classification, setClassification] = useState<(typeof CARD_CLASSES)[number]>('all');
  const [tier, setTier] = useState('all');
  const [favOnly, setFavOnly] = useState(false);
  const [oppRegion, setOppRegion] = useState('all');

  const favCount = countByPrefix('bd2:bnd_card:');

  const oppRegions = useMemo(() => {
    return Array.from(new Set(opponents.map((o) => o.region))).sort();
  }, [opponents]);

  const filteredOpponents = useMemo(() => {
    if (oppRegion === 'all') return opponents;
    return opponents.filter((o) => o.region === oppRegion);
  }, [opponents, oppRegion]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return cards.filter((card) => {
      if (favOnly && !isBookmarked(`bd2:bnd_card:${card.id}`)) return false;
      if (classification !== 'all' && card.classification !== classification) return false;
      if (tier !== 'all' && String(card.tier) !== tier) return false;
      if (!q) return true;
      return `${card.name} ${card.index} ${card.classification} ${card.family ?? ''} ${card.effect} ${card.opponent ?? ''} ${card.region ?? ''} ${card.rank ?? ''}`
        .toLowerCase()
        .includes(q);
    });
  }, [cards, search, classification, tier, favOnly, isBookmarked]);

  return (
    <>
      <section className="filter-card" aria-label="Filter B 'n' D cards">
        <div className="filter-grid filter-grid-3">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search card name, number, family, effect..."
            ariaLabel="Search B 'n' D cards"
          />

          <select
            className="search-input"
            style={{ paddingLeft: '0.85rem' }}
            value={tier}
            onChange={(e) => setTier(e.target.value)}
            aria-label="Filter by star tier"
          >
            <option value="all">All Star Tiers</option>
            {[1, 2, 3, 4, 5].map((t) => (
              <option key={t} value={String(t)}>
                {'★'.repeat(t)} Tier {t}
              </option>
            ))}
          </select>

          <div className="filter-pills" role="group" aria-label="Filter card classification">
            {CARD_CLASSES.map((c) => (
              <button
                key={c}
                type="button"
                className={`filter-pill ${classification === c ? 'active' : ''}`}
                aria-pressed={classification === c}
                onClick={() => setClassification(c)}
              >
                {c === 'all' ? 'All Cards' : `${c}s`}
              </button>
            ))}
            <button
              type="button"
              className={`filter-pill ${favOnly ? 'active' : ''}`}
              aria-pressed={favOnly}
              onClick={() => setFavOnly((v) => !v)}
            >
              ★ Bookmarks ({favCount})
            </button>
          </div>
        </div>

        <div style={{ marginTop: '0.85rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem', fontSize: '0.86rem', color: 'var(--text-muted)' }}>
          <span>
            Showing <strong style={{ color: 'var(--text-primary)' }}>{filtered.length}</strong> of {cards.length} cards
          </span>
          {(search || classification !== 'all' || tier !== 'all' || favOnly) && (
            <button
              type="button"
              className="btn-ghost"
              onClick={() => {
                setSearch('');
                setClassification('all');
                setTier('all');
                setFavOnly(false);
              }}
            >
              Reset filters
            </button>
          )}
        </div>
      </section>

      {opponents.length > 0 && (
        <details className="filter-card" style={{ marginBottom: '1.5rem' }}>
          <summary style={{ cursor: 'pointer', fontWeight: 700, color: 'var(--gold)', fontSize: '0.98rem' }}>
            B &apos;n&apos; D Opponent NPC Locations &amp; Decks ({opponents.length} Featured NPCs)
          </summary>
          <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
            Click any reward or signature card button to jump straight to that card in the gallery below.
          </p>

          <div className="filter-pills" style={{ marginTop: '0.75rem', marginBottom: '1rem' }} role="group" aria-label="Filter opponents by region">
            <button
              type="button"
              className={`filter-pill ${oppRegion === 'all' ? 'active' : ''}`}
              aria-pressed={oppRegion === 'all'}
              onClick={() => setOppRegion('all')}
            >
              All Regions ({opponents.length})
            </button>
            {oppRegions.map((reg) => (
              <button
                key={reg}
                type="button"
                className={`filter-pill ${oppRegion === reg ? 'active' : ''}`}
                aria-pressed={oppRegion === reg}
                onClick={() => setOppRegion(reg)}
              >
                {reg}
              </button>
            ))}
          </div>

          <div className="card-grid">
            {filteredOpponents.map((opp) => (
              <article key={opp.id} className="codex-card" style={{ gap: '0.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                  <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.02rem' }}>{opp.name}</h3>
                  <span className="role-badge" style={{ borderColor: 'var(--border-gold)', color: 'var(--gold)', background: 'var(--gold-soft)' }}>
                    {opp.rank}
                  </span>
                </div>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  <strong style={{ color: 'var(--text-primary)' }}>{opp.region}</strong> · {opp.location}
                </p>
                <p style={{ fontSize: '0.82rem', color: 'var(--crystal)' }}>
                  Deck: {opp.deckTheme}
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem' }}>
                  {opp.rewardCards.map((cardName) => (
                    <button
                      key={`rw-${opp.id}-${cardName}`}
                      type="button"
                      className="filter-pill"
                      style={{ fontSize: '0.74rem', padding: '0.2rem 0.5rem' }}
                      onClick={() => setSearch(cardName)}
                    >
                      ★ {cardName}
                    </button>
                  ))}
                  {opp.signatureCards.map((cardName) => (
                    <button
                      key={`sig-${opp.id}-${cardName}`}
                      type="button"
                      className="filter-pill"
                      style={{ fontSize: '0.74rem', padding: '0.2rem 0.5rem', opacity: 0.85 }}
                      onClick={() => setSearch(cardName)}
                    >
                      {cardName}
                    </button>
                  ))}
                </div>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{opp.strategyTip}</p>
              </article>
            ))}
          </div>
        </details>
      )}

      {filtered.length === 0 ? (
        <div className="codex-card" style={{ textAlign: 'center', padding: '2rem', alignItems: 'center' }}>
          <p style={{ color: 'var(--text-muted)' }}>No B &apos;n&apos; D cards match your current filters.</p>
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              setSearch('');
              setClassification('all');
              setTier('all');
              setFavOnly(false);
            }}
          >
            Reset filters
          </button>
        </div>
      ) : (
      <section className="card-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(min(340px, 100%), 1fr))' }} aria-label="B 'n' D card gallery">
        {filtered.map((card) => (
          <article key={card.id} className="codex-card" style={{ flexDirection: 'row', alignItems: 'stretch', gap: '1rem' }}>
            <div style={{ flexShrink: 0, width: '124px' }}>
              <img
                src={`/assets/bd2/cards/${card.id}.png`}
                alt={`${card.name} card`}
                width={124}
                height={159}
                loading="lazy"
                style={{ width: '124px', height: '159px', objectFit: 'contain', borderRadius: '8px', background: 'var(--bg-abyss)' }}
              />
            </div>

            <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.4rem' }}>
                <span className="role-badge">#{card.index} · {card.classification}</span>
                <span style={{ color: 'var(--gold)', fontSize: '0.82rem' }}>{'★'.repeat(card.tier || 1)}</span>
              </div>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.08rem' }}>{card.name}</h2>
              {card.family && (
                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Family: {card.family}</span>
              )}
              {card.opponent && (
                <span style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                  Source: <strong style={{ color: 'var(--text-primary)' }}>{card.opponent}</strong> · {card.region} ({card.rank})
                </span>
              )}
              <p
                style={{
                  fontSize: '0.84rem',
                  color: 'var(--text-secondary)',
                  background: 'var(--bg-surface-elevated)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: '8px',
                  padding: '0.55rem 0.7rem',
                  flex: 1,
                }}
              >
                {card.effect}
              </p>
              <div style={{ marginTop: 'auto' }}>
                <BookmarkButton entityId={`bd2:bnd_card:${card.id}`} />
              </div>
            </div>
          </article>
        ))}
      </section>
      )}
    </>
  );
}
