'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { BookmarkButton } from '@/components/BookmarkButton';
import { useBookmarks } from '@/components/BookmarksProvider';
import { SortIcon, StarIcon } from '@/components/Icons';
import { SearchInput } from '@/components/SearchInput';
import { useViewMode, ViewModeToggle } from '@/components/ViewModeToggle';
import { AttackText } from '@/components/digimon/AttackText';
import type { DigimonCardRecord } from '@/lib/digimon-fusion';

const CATEGORY_TABS = [
  { key: 'all', label: 'All Cards', icon: '/assets/digimon/ui/spec-all.svg' },
  { key: 'Fire', label: 'Fire', icon: '/assets/digimon/ui/spec-fire.svg' },
  { key: 'Ice', label: 'Ice', icon: '/assets/digimon/ui/spec-ice.svg' },
  { key: 'Nature', label: 'Nature', icon: '/assets/digimon/ui/spec-nature.svg' },
  { key: 'Darkness', label: 'Darkness', icon: '/assets/digimon/ui/spec-darkness.svg' },
  { key: 'Rare', label: 'Rare', icon: '/assets/digimon/ui/spec-rare.svg' },
  { key: 'Partner', label: 'Partner', icon: '/assets/digimon/ui/spec-partner.svg' },
  { key: 'Option', label: 'Option', icon: '/assets/digimon/ui/spec-option.svg' },
] as const;

const LEVELS = ['all', 'U', 'C', 'R', 'A', 'R P', 'Option'] as const;

type SortField =
  | 'no'
  | 'name'
  | 'level'
  | 'specialty'
  | 'hp'
  | 'dp'
  | 'plusP'
  | 'circle'
  | 'triangle'
  | 'x'
  | 'support';

function numOrNeg(v: unknown): number {
  const n = parseInt(String(v ?? ''), 10);
  return Number.isNaN(n) ? -1 : n;
}

export function DigimonCardsExplorer({
  cards,
  initialSpecialty = 'all',
  initialQuery = '',
}: {
  cards: DigimonCardRecord[];
  initialSpecialty?: string;
  initialQuery?: string;
}) {
  const [viewMode, setViewMode] = useViewMode('digimon_view_cards', 'table');
  const { isBookmarked, countByPrefix } = useBookmarks();

  const [search, setSearch] = useState(initialQuery);
  const [category, setCategory] = useState<string>(
    CATEGORY_TABS.some((t) => t.key.toLowerCase() === initialSpecialty.toLowerCase())
      ? CATEGORY_TABS.find((t) => t.key.toLowerCase() === initialSpecialty.toLowerCase())!.key
      : 'all'
  );
  const [level, setLevel] = useState<string>('all');
  const [favOnly, setFavOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortField>('no');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  const favCount = countByPrefix('digimon:card:');

  const catCounts = useMemo(() => {
    const counts: Record<string, number> = { all: cards.length };
    for (const c of cards) {
      const cat = c.category || (c.level === 'R P' ? 'Partner' : c.specialty);
      counts[cat] = (counts[cat] ?? 0) + 1;
    }
    return counts;
  }, [cards]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = cards.filter((c) => {
      if (favOnly && !isBookmarked(`digimon:card:${c.slug}`)) return false;
      const cardCat = c.category || (c.level === 'R P' ? 'Partner' : c.specialty);
      if (category !== 'all' && cardCat.toLowerCase() !== category.toLowerCase()) return false;
      if (level !== 'all' && c.level !== level) return false;
      if (!q) return true;
      return [
        c.no,
        c.name,
        c.specialty,
        cardCat,
        c.level,
        c.circle,
        c.triangle,
        c.x,
        c.support,
        c.effect,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });

    const dir = sortDir === 'asc' ? 1 : -1;
    return [...list].sort((a, b) => {
      let cmp = 0;
      if (sortBy === 'no' || sortBy === 'hp' || sortBy === 'dp' || sortBy === 'plusP') {
        cmp = numOrNeg(a[sortBy]) - numOrNeg(b[sortBy]);
      } else {
        cmp = String(a[sortBy] ?? '').localeCompare(String(b[sortBy] ?? ''));
      }
      if (cmp === 0) cmp = numOrNeg(a.no) - numOrNeg(b.no);
      return cmp * dir;
    });
  }, [cards, search, category, level, favOnly, sortBy, sortDir, isBookmarked]);

  function toggleSort(field: SortField) {
    if (sortBy === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(field);
      setSortDir(field === 'hp' || field === 'dp' || field === 'plusP' ? 'desc' : 'asc');
    }
  }

  return (
    <>
      <div className="cat-tabs" role="tablist" aria-label="Digimon card categories">
        {CATEGORY_TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={category === t.key}
            className={`cat-tab ${category === t.key ? 'active' : ''}`}
            onClick={() => setCategory(t.key)}
          >
            <img src={t.icon} alt="" width={16} height={16} aria-hidden="true" />
            <span>{t.label}</span>
            <span className="cat-count">{catCounts[t.key] ?? 0}</span>
          </button>
        ))}

        <button
          type="button"
          className={`cat-tab ${favOnly ? 'active' : ''}`}
          aria-pressed={favOnly}
          onClick={() => setFavOnly((v) => !v)}
          style={
            favOnly
              ? { borderColor: 'var(--border-gold)', color: 'var(--gold)', background: 'var(--gold-soft)' }
              : undefined
          }
        >
          <StarIcon size={14} filled={favOnly} />
          <span>Bookmarks</span>
          <span className="cat-count">{favCount}</span>
        </button>
      </div>

      <section className="filter-card" aria-label="Filter Digimon cards">
        <div className="filter-grid filter-grid-equal-3">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search card #, name, attack, or support effect..."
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
            value={`${sortBy}:${sortDir}`}
            onChange={(e) => {
              const [k, d] = e.target.value.split(':');
              setSortBy(k as SortField);
              setSortDir(d as 'asc' | 'desc');
            }}
            aria-label="Sort Digimon cards"
          >
            <option value="no:asc">Sort: Card # (Low → High)</option>
            <option value="no:desc">Sort: Card # (High → Low)</option>
            <option value="name:asc">Sort: Name (A → Z)</option>
            <option value="hp:desc">Sort: Highest HP</option>
            <option value="dp:desc">Sort: Highest DP</option>
            <option value="plusP:desc">Sort: Highest +P</option>
          </select>
        </div>

        <div style={{ marginTop: '0.85rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.65rem', fontSize: '0.86rem', color: 'var(--text-muted)' }}>
          <span>
            Showing <strong style={{ color: 'var(--text-primary)' }}>{filtered.length}</strong> of {cards.length} cards
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
            {(search || category !== 'all' || level !== 'all' || favOnly) && (
              <button
                type="button"
                className="btn-ghost"
                onClick={() => {
                  setSearch('');
                  setCategory('all');
                  setLevel('all');
                  setFavOnly(false);
                }}
              >
                Reset filters
              </button>
            )}
            <ViewModeToggle mode={viewMode} onChange={setViewMode} />
          </div>
        </div>
      </section>

      {filtered.length === 0 ? (
        <div className="codex-card" style={{ textAlign: 'center', padding: '2.5rem' }}>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '0.75rem' }}>No cards match your criteria.</p>
          <button
            type="button"
            className="btn-primary"
            style={{ alignSelf: 'center' }}
            onClick={() => {
              setSearch('');
              setCategory('all');
              setLevel('all');
              setFavOnly(false);
            }}
          >
            Reset filters
          </button>
        </div>
      ) : viewMode === 'table' ? (
        <div className="table-wrap">
          <table className="codex-table" aria-label="Digimon Card Battle sortable table">
            <thead>
              <tr>
                <th>
                  <button type="button" className={`th-sort-btn ${sortBy === 'no' ? 'active' : ''}`} onClick={() => toggleSort('no')}>
                    No. <SortIcon dir={sortBy === 'no' ? sortDir : null} />
                  </button>
                </th>
                <th>Icon</th>
                <th>
                  <button type="button" className={`th-sort-btn ${sortBy === 'name' ? 'active' : ''}`} onClick={() => toggleSort('name')}>
                    Name <SortIcon dir={sortBy === 'name' ? sortDir : null} />
                  </button>
                </th>
                <th>
                  <button type="button" className={`th-sort-btn ${sortBy === 'level' ? 'active' : ''}`} onClick={() => toggleSort('level')}>
                    Lv <SortIcon dir={sortBy === 'level' ? sortDir : null} />
                  </button>
                </th>
                <th>
                  <button type="button" className={`th-sort-btn ${sortBy === 'specialty' ? 'active' : ''}`} onClick={() => toggleSort('specialty')}>
                    Specialty <SortIcon dir={sortBy === 'specialty' ? sortDir : null} />
                  </button>
                </th>
                <th>
                  <button type="button" className={`th-sort-btn ${sortBy === 'hp' ? 'active' : ''}`} onClick={() => toggleSort('hp')}>
                    HP <SortIcon dir={sortBy === 'hp' ? sortDir : null} />
                  </button>
                </th>
                <th>
                  <button type="button" className={`th-sort-btn ${sortBy === 'dp' ? 'active' : ''}`} onClick={() => toggleSort('dp')}>
                    DP <SortIcon dir={sortBy === 'dp' ? sortDir : null} />
                  </button>
                </th>
                <th>
                  <button type="button" className={`th-sort-btn ${sortBy === 'plusP' ? 'active' : ''}`} onClick={() => toggleSort('plusP')}>
                    +P <SortIcon dir={sortBy === 'plusP' ? sortDir : null} />
                  </button>
                </th>
                <th>
                  <button type="button" className={`th-sort-btn ${sortBy === 'circle' ? 'active' : ''}`} onClick={() => toggleSort('circle')}>
                    <img src="/assets/digimon/ui/circle.svg" alt="Circle" width={14} height={14} /> Attack <SortIcon dir={sortBy === 'circle' ? sortDir : null} />
                  </button>
                </th>
                <th>
                  <button type="button" className={`th-sort-btn ${sortBy === 'triangle' ? 'active' : ''}`} onClick={() => toggleSort('triangle')}>
                    <img src="/assets/digimon/ui/triangle.svg" alt="Triangle" width={14} height={14} /> Attack <SortIcon dir={sortBy === 'triangle' ? sortDir : null} />
                  </button>
                </th>
                <th>
                  <button type="button" className={`th-sort-btn ${sortBy === 'x' ? 'active' : ''}`} onClick={() => toggleSort('x')}>
                    <img src="/assets/digimon/ui/x.svg" alt="X" width={14} height={14} /> Attack <SortIcon dir={sortBy === 'x' ? sortDir : null} />
                  </button>
                </th>
                <th>
                  <button type="button" className={`th-sort-btn ${sortBy === 'support' ? 'active' : ''}`} onClick={() => toggleSort('support')}>
                    Support / Effect <SortIcon dir={sortBy === 'support' ? sortDir : null} />
                  </button>
                </th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((card) => (
                <tr key={card.slug}>
                  <td style={{ fontFamily: 'var(--font-mono)', whiteSpace: 'nowrap', color: 'var(--text-muted)' }}>
                    #{card.no}
                  </td>
                  <td>
                    {card.imagePath && (
                      <Link href={`/digimon/cards/${card.slug}`}>
                        <img
                          src={card.imagePath}
                          alt={card.name}
                          width={34}
                          height={42}
                          loading="lazy"
                          style={{ width: '34px', height: '42px', objectFit: 'cover', borderRadius: '5px' }}
                        />
                      </Link>
                    )}
                  </td>
                  <td style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>
                    <Link href={`/digimon/cards/${card.slug}`} style={{ color: 'var(--crystal)' }}>
                      {card.name}
                    </Link>
                  </td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <span className="role-badge">{card.level || '—'}</span>
                  </td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <span className={`spec-badge spec-${card.specialty.toLowerCase()}`}>
                      {card.specialty}
                    </span>
                  </td>
                  <td style={{ fontFamily: 'var(--font-tech)', fontWeight: 700, whiteSpace: 'nowrap' }}>{card.hp || '—'}</td>
                  <td style={{ fontFamily: 'var(--font-tech)', whiteSpace: 'nowrap' }}>{card.dp || '—'}</td>
                  <td style={{ fontFamily: 'var(--font-tech)', whiteSpace: 'nowrap' }}>{card.plusP || '—'}</td>
                  <td style={{ fontSize: '0.8rem', minWidth: '130px' }}>
                    <AttackText text={card.circle} />
                  </td>
                  <td style={{ fontSize: '0.8rem', minWidth: '130px' }}>
                    <AttackText text={card.triangle} />
                  </td>
                  <td style={{ fontSize: '0.8rem', minWidth: '130px' }}>
                    <AttackText text={card.x} />
                  </td>
                  <td style={{ fontSize: '0.8rem', minWidth: '190px', color: 'var(--text-secondary)' }}>
                    <AttackText text={card.effect || card.support} />
                  </td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <div style={{ display: 'inline-flex', gap: '0.35rem', alignItems: 'center' }}>
                      <Link
                        href={`/digimon/fusion?card=${encodeURIComponent(card.name)}`}
                        className="btn-ghost"
                        style={{ padding: '0.24rem 0.5rem', fontSize: '0.74rem' }}
                      >
                        Fuse →
                      </Link>
                      <BookmarkButton entityId={`digimon:card:${card.slug}`} compact />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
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
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                    <img src="/assets/digimon/ui/circle.svg" alt="Circle" width={14} height={14} className="attack-inline-icon" />
                    <AttackText text={card.circle} />
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                    <img src="/assets/digimon/ui/triangle.svg" alt="Triangle" width={14} height={14} className="attack-inline-icon" />
                    <AttackText text={card.triangle} />
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                    <img src="/assets/digimon/ui/x.svg" alt="X" width={14} height={14} className="attack-inline-icon" />
                    <AttackText text={card.x} />
                  </div>
                  {card.support && (
                    <div style={{ marginTop: '0.2rem', color: 'var(--crystal)' }}>
                      <strong>Support: </strong><AttackText text={card.support} />
                    </div>
                  )}
                </div>
              ) : (
                <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                  <AttackText text={card.effect || card.support} />
                </p>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.78rem', color: 'var(--text-muted)', paddingTop: '0.35rem', borderTop: '1px solid var(--border-subtle)', marginTop: 'auto' }}>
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
      )}
    </>
  );
}
