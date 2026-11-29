'use client';

import { useMemo, useState } from 'react';
import { BookmarkButton } from '@/components/BookmarkButton';
import { SearchInput } from '@/components/SearchInput';
import type { Bd2EnemyRecord } from '@/lib/codex-data';

const CLASSES = ['all', 'Asterisk Boss', 'Rare Monster', 'Monster'] as const;

export function BestiaryExplorer({
  enemies,
  initialQuery = '',
}: {
  enemies: Bd2EnemyRecord[];
  initialQuery?: string;
}) {
  const [search, setSearch] = useState(initialQuery);
  const [classification, setClassification] = useState<(typeof CLASSES)[number]>('all');
  const [family, setFamily] = useState('all');
  const [hideSpoilers, setHideSpoilers] = useState(false);

  const families = useMemo(() => {
    return Array.from(new Set(enemies.map((e) => e.family).filter((v): v is string => Boolean(v)))).sort();
  }, [enemies]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enemies.filter((enemy) => {
      if (classification !== 'all' && enemy.classification !== classification) return false;
      if (family !== 'all' && enemy.family !== family) return false;
      if (!q) return true;
      const hay = [
        enemy.name,
        enemy.classification,
        enemy.family,
        enemy.location,
        enemy.spawnCoords?.region,
        enemy.spawnCoords?.sector,
        enemy.spawnCoords?.landmark,
        enemy.spawnCoords?.directions,
        enemy.chapter,
        ...(enemy.weaknesses ?? []),
        ...(enemy.drops ?? []),
        ...(enemy.steals ?? []),
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [enemies, search, classification, family]);

  return (
    <>
      <section className="filter-card" aria-label="Filter Bravely Default II bestiary">
        <div className="filter-grid" style={{ gridTemplateColumns: 'minmax(200px, 1fr) minmax(150px, 200px) auto' }}>
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search enemy, weakness, drop, location..."
            ariaLabel="Search enemies"
          />

          <select
            className="search-input"
            style={{ paddingLeft: '0.85rem' }}
            value={family}
            onChange={(e) => setFamily(e.target.value)}
            aria-label="Filter by enemy family"
          >
            <option value="all">All Families ({families.length})</option>
            {families.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>

          <div className="filter-pills" role="group" aria-label="Filter enemy classification">
            {CLASSES.map((c) => (
              <button
                key={c}
                type="button"
                className={`filter-pill ${classification === c ? 'active' : ''}`}
                onClick={() => setClassification(c)}
              >
                {c === 'all' ? 'All' : c === 'Monster' ? 'Regular' : c}
              </button>
            ))}
          </div>
        </div>

        <div style={{ marginTop: '0.85rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.65rem', fontSize: '0.86rem', color: 'var(--text-muted)' }}>
          <span>
            Showing <strong style={{ color: 'var(--text-primary)' }}>{filtered.length}</strong> of {enemies.length} entries
          </span>
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <button
              type="button"
              className={`filter-pill ${hideSpoilers ? 'active' : ''}`}
              aria-pressed={hideSpoilers}
              onClick={() => setHideSpoilers((v) => !v)}
            >
              {hideSpoilers ? 'Boss Spoilers Hidden' : 'Boss Spoilers Revealed'}
            </button>
            {(search || classification !== 'all' || family !== 'all') && (
              <button
                type="button"
                className="btn-ghost"
                onClick={() => {
                  setSearch('');
                  setClassification('all');
                  setFamily('all');
                }}
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </section>

      <section className="card-grid" aria-label="Bestiary cards">
        {filtered.map((enemy) => {
          const isSpoiler = hideSpoilers && enemy.classification === 'Asterisk Boss';
          const hpDisplay = enemy.hp !== undefined && enemy.hp !== null && enemy.hp !== '' ? String(enemy.hp) : '—';
          return (
            <article key={enemy.id} className="codex-card" style={isSpoiler ? { filter: 'blur(5px)', opacity: 0.7 } : undefined}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                <div>
                  <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.12rem', fontWeight: 700 }}>{enemy.name}</h2>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    {enemy.family || 'Unknown'} · Lv. {enemy.level ?? '—'} · HP <strong style={{ color: 'var(--text-primary)' }}>{hpDisplay}</strong>
                  </p>
                </div>
                <span
                  className="role-badge"
                  style={
                    enemy.classification === 'Asterisk Boss'
                      ? { borderColor: 'var(--border-gold)', color: 'var(--gold)', background: 'var(--gold-soft)' }
                      : undefined
                  }
                >
                  {enemy.classification}
                </span>
              </div>

              {enemy.location && (
                <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                  Location: {enemy.location}
                </p>
              )}

              {enemy.spawnCoords && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem',
                    padding: '0.6rem',
                    borderRadius: '8px',
                    background: 'var(--bg-surface-elevated)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <svg
                    viewBox="0 0 100 100"
                    width={64}
                    height={64}
                    role="img"
                    aria-label={`${enemy.spawnCoords.region} spawn radar at ${enemy.spawnCoords.sector}`}
                    style={{
                      flexShrink: 0,
                      borderRadius: '6px',
                      border: '1px solid var(--border-card)',
                      background: 'var(--bg-abyss)',
                    }}
                  >
                    <line x1="50" y1="6" x2="50" y2="94" stroke="currentColor" strokeOpacity="0.18" strokeDasharray="2 2" />
                    <line x1="6" y1="50" x2="94" y2="50" stroke="currentColor" strokeOpacity="0.18" strokeDasharray="2 2" />
                    <rect x="6" y="6" width="88" height="88" rx="6" fill="none" stroke="currentColor" strokeOpacity="0.22" />
                    <text x="50" y="16" textAnchor="middle" fontSize="9" fill="currentColor" opacity="0.6">N</text>
                    <text x="50" y="92" textAnchor="middle" fontSize="9" fill="currentColor" opacity="0.6">S</text>
                    <text x="12" y="53" textAnchor="middle" fontSize="9" fill="currentColor" opacity="0.6">W</text>
                    <text x="88" y="53" textAnchor="middle" fontSize="9" fill="currentColor" opacity="0.6">E</text>
                    <circle
                      cx={Math.max(8, Math.min(92, enemy.spawnCoords.x))}
                      cy={Math.max(8, Math.min(92, enemy.spawnCoords.y))}
                      r="10"
                      fill="#fbbf24"
                      fillOpacity="0.25"
                    />
                    <circle
                      cx={Math.max(8, Math.min(92, enemy.spawnCoords.x))}
                      cy={Math.max(8, Math.min(92, enemy.spawnCoords.y))}
                      r="5"
                      fill="#fbbf24"
                      stroke="#ffffff"
                      strokeWidth="1.5"
                    />
                  </svg>
                  <div style={{ fontSize: '0.78rem', lineHeight: 1.4 }}>
                    <div style={{ fontWeight: 700, color: 'var(--gold)' }}>
                      {enemy.spawnCoords.region} · {enemy.spawnCoords.sector}
                    </div>
                    <div style={{ color: 'var(--text-primary)' }}>{enemy.spawnCoords.landmark}</div>
                    <div style={{ color: 'var(--text-muted)', marginTop: '0.15rem' }}>{enemy.spawnCoords.directions}</div>
                  </div>
                </div>
              )}

              {enemy.weaknesses && enemy.weaknesses.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem' }}>
                  {enemy.weaknesses.map((w) => (
                    <span
                      key={w}
                      style={{
                        fontSize: '0.75rem',
                        padding: '0.12rem 0.45rem',
                        borderRadius: '5px',
                        background: 'var(--bg-surface-elevated)',
                        border: '1px solid var(--border-subtle)',
                        color: 'var(--crystal)',
                      }}
                    >
                      Weak: {w}
                    </span>
                  ))}
                </div>
              )}

              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                {enemy.drops && enemy.drops.length > 0 && <span>Drops: {enemy.drops.join(', ')}</span>}
                {enemy.steals && enemy.steals.length > 0 && <span>Steals: {enemy.steals.join(', ')}</span>}
                {enemy.notes && <span style={{ color: 'var(--text-secondary)', marginTop: '0.2rem' }}>{enemy.notes}</span>}
              </div>

              <div style={{ marginTop: 'auto' }}>
                <BookmarkButton entityId={`bd2:enemy:${enemy.id}`} />
              </div>
            </article>
          );
        })}
      </section>
    </>
  );
}
