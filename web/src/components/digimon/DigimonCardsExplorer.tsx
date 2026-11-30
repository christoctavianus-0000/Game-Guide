'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { BookmarkButton } from '@/components/BookmarkButton';
import { SearchInput } from '@/components/SearchInput';
import { AttackText } from '@/components/digimon/AttackText';
import type { DigimonCardRecord } from '@/lib/digimon-fusion';

const SPECIALTIES = ['all', 'Fire', 'Ice', 'Nature', 'Darkness', 'Rare', 'Option'] as const;
const LEVELS = ['all', 'R', 'R P', 'C', 'U', 'A', 'Option'] as const;
const SORTS = [
  { value: 'no', label: 'Sort: Card #' },
  { value: 'name', label: 'Sort: Name' },
  { value: 'hp', label: 'Sort: Highest HP' },
  { value: 'mat', label: 'Sort: Material Value' },
  { value: 'res', label: 'Sort: Result Value' },
] as const;

export function DigimonCardsExplorer({
  cards,
  initialSpecialty = 'all',
  initialQuery = '',
}: {
  cards: DigimonCardRecord[];
  initialSpecialty?: string;
  initialQuery?: string;
}) {
  const [search, setSearch] = useState(initialQuery);
  const [specialty, setSpecialty] = useState<string>(
    SPECIALTIES.includes(initialSpecialty as (typeof SPECIALTIES)[number])
      ? initialSpecialty
      : 'all'
  );
  const [level, setLevel] = useState<string>('all');
  const [sortBy, setSortBy] = useState<(typeof SORTS)[number]['value']>('no');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = cards.filter((c) => {
      if (specialty !== 'all' && c.specialty !== specialty) return false;
      if (level !== 'all' && c.level !== level) return false;
      if (!q) return true;
      const hay = [
        c.no,
        c.name,
        c.specialty,
        c.level,
        c.circle,
        c.triangle,
        c.x,
        c.support,
        c.effect,
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });

    const numOrNeg = (v: unknown) => {
      const n = parseInt(String(v ?? ''), 10);
      return Number.isNaN(n) ? -1 : n;
    };

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case 'name':
          return a.name.localeCompare(b.name);
        case 'hp':
          return numOrNeg(b.hp) - numOrNeg(a.hp) || a.no.localeCompare(b.no);
        case 'mat':
          return numOrNeg(b.materialValue) - numOrNeg(a.materialValue) || a.no.localeCompare(b.no);
        case 'res':
          return numOrNeg(b.resultValue) - numOrNeg(a.resultValue) || a.no.localeCompare(b.no);
        default:
          return a.no.localeCompare(b.no);
      }
    });
  }, [cards, search, specialty, level, sortBy]);

  return (
    <>
      <section className="filter-card" aria-label="Filter Digimon cards">
        <div
          className="filter-grid"
          style={{ gridTemplateColumns: 'minmax(210px, 1fr) minmax(135px, 170px) minmax(150px, 195px)' }}
        >
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search card #, name, attack, support effect..."
            ariaLabel="Search Digimon cards"
          />

          <select
            className="search-input"
            style={{ paddingLeft: '0.85rem' }}
            value={level}
            onChange={(e) => setLevel(e.target.value)}
            aria-label="Filter by card level"
          >
            {LEVELS.map((lv) => (
              <option key={lv} value={lv}>
                {lv === 'all' ? 'All Levels' : `Level ${lv}`}
              </option>
            ))}
          </select>

          <select
            className="search-input"
            style={{ paddingLeft: '0.85rem' }}
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as (typeof SORTS)[number]['value'])}
            aria-label="Sort Digimon cards"
          >
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-pills" style={{ marginTop: '0.85rem' }} role="group" aria-label="Filter by specialty">
          {SPECIALTIES.map((sp) => (
            <button
              key={sp}
              type="button"
              className={`filter-pill ${specialty === sp ? 'active' : ''}`}
              onClick={() => setSpecialty(sp)}
            >
              {sp === 'all' ? 'All Specialties' : sp}
            </button>
          ))}
        </div>

        <div style={{ marginTop: '0.85rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.86rem', color: 'var(--text-muted)' }}>
          <span>
            Showing <strong style={{ color: 'var(--text-primary)' }}>{filtered.length}</strong> of {cards.length} cards
          </span>
          {(search || specialty !== 'all' || level !== 'all') && (
            <button
              type="button"
              className="btn-ghost"
              onClick={() => {
                setSearch('');
                setSpecialty('all');
                setLevel('all');
              }}
            >
              Reset Filters
            </button>
          )}
        </div>
      </section>

      <section className="card-grid" aria-label="Digimon cards grid">
        {filtered.map((card) => (
          <article key={card.slug} className="codex-card codex-card-interactive" style={{ gap: '0.7rem' }}>
            <div style={{ display: 'flex', gap: '0.85rem', alignItems: 'flex-start' }}>
              {card.imagePath && (
                <Link href={`/digimon/cards/${card.slug}`} style={{ flexShrink: 0 }}>
                  <img
                    src={card.imagePath}
                    alt={`${card.name} card`}
                    width={74}
                    height={92}
                    loading="lazy"
                    style={{
                      width: '74px',
                      height: '92px',
                      objectFit: 'cover',
                      borderRadius: '8px',
                      border: '1px solid var(--border-card)',
                    }}
                  />
                </Link>
              )}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    #{card.no} · Lv.{card.level}
                  </span>
                  <span className={`spec-badge spec-${card.specialty.toLowerCase()}`}>{card.specialty}</span>
                </div>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.12rem', marginTop: '0.2rem' }}>
                  <Link href={`/digimon/cards/${card.slug}`} style={{ color: 'var(--text-primary)' }}>
                    {card.name}
                  </Link>
                </h2>
                {card.specialty !== 'Option' ? (
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                    HP <strong>{card.hp || '—'}</strong> · DP <strong>{card.dp || '—'}</strong> · +P <strong>{card.plusP || '—'}</strong>
                  </p>
                ) : (
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>Option Card</p>
                )}
              </div>
            </div>

            {card.specialty !== 'Option' ? (
              <div style={{ fontSize: '0.79rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                <div>
                  <strong style={{ color: 'var(--text-muted)' }}>◯ </strong>
                  <AttackText text={card.circle} />
                </div>
                <div>
                  <strong style={{ color: 'var(--text-muted)' }}>△ </strong>
                  <AttackText text={card.triangle} />
                </div>
                <div>
                  <strong style={{ color: 'var(--text-muted)' }}>✕ </strong>
                  <AttackText text={card.x} />
                </div>
                {card.support && (
                  <div style={{ marginTop: '0.2rem', color: 'var(--crystal)' }}>
                    <strong>Support: </strong>
                    <AttackText text={card.support} />
                  </div>
                )}
              </div>
            ) : (
              <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                <AttackText text={card.effect || card.support} />
              </p>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.78rem', color: 'var(--text-muted)', paddingTop: '0.35rem', borderTop: '1px solid var(--border-subtle)' }}>
              <span>
                Mat: <strong style={{ color: 'var(--gold)' }}>{String(card.materialValue)}</strong> · Res:{' '}
                <strong style={{ color: 'var(--crystal)' }}>{String(card.resultValue)}</strong>
              </span>
              <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                <Link href={`/digimon/fusion?card=${encodeURIComponent(card.name)}`} className="btn-ghost" style={{ padding: '0.28rem 0.6rem', fontSize: '0.76rem' }}>
                  Fuse →
                </Link>
                <BookmarkButton entityId={`digimon:card:${card.slug}`} />
              </div>
            </div>
          </article>
        ))}
      </section>
    </>
  );
}
