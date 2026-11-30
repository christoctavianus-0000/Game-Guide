'use client';

import { useMemo, useState } from 'react';
import { BookmarkButton } from '@/components/BookmarkButton';
import { useBookmarks } from '@/components/BookmarksProvider';
import { DetailModal } from '@/components/DetailModal';
import { SearchInput } from '@/components/SearchInput';
import { useViewMode, ViewModeToggle } from '@/components/ViewModeToggle';
import type { Bd2EnemyRecord } from '@/lib/codex-data';

const CLASSES = ['all', 'Asterisk Boss', 'Rare Monster', 'Monster'] as const;

type SortField = 'name' | 'classification' | 'family' | 'level' | 'hp';

function parseHpNum(hp: string | number | undefined): number {
  const m = String(hp ?? '').replace(/,/g, '').match(/\d+/);
  return m ? Number(m[0]) : 0;
}

export function BestiaryExplorer({
  enemies,
  initialQuery = '',
}: {
  enemies: Bd2EnemyRecord[];
  initialQuery?: string;
}) {
  const [viewMode, setViewMode] = useViewMode('bd2_view_bestiary', 'table');
  const { isBookmarked, countByPrefix } = useBookmarks();

  const [search, setSearch] = useState(initialQuery);
  const [classification, setClassification] = useState<(typeof CLASSES)[number]>('all');
  const [family, setFamily] = useState('all');
  const [favOnly, setFavOnly] = useState(false);
  const [hideSpoilers, setHideSpoilers] = useState(false);
  const [sortField, setSortField] = useState<SortField>('name');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [selectedEnemy, setSelectedEnemy] = useState<Bd2EnemyRecord | null>(null);

  const favCount = countByPrefix('bd2:enemy:');

  const families = useMemo(() => {
    return Array.from(new Set(enemies.map((e) => e.family).filter((v): v is string => Boolean(v)))).sort();
  }, [enemies]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = enemies.filter((enemy) => {
      if (favOnly && !isBookmarked(`bd2:enemy:${enemy.id}`)) return false;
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

    const dir = sortDir === 'asc' ? 1 : -1;
    return [...list].sort((a, b) => {
      if (sortField === 'level') {
        const cmp = (Number(a.level) || 0) - (Number(b.level) || 0);
        return cmp !== 0 ? cmp * dir : a.name.localeCompare(b.name);
      }
      if (sortField === 'hp') {
        const cmp = parseHpNum(a.hp) - parseHpNum(b.hp);
        return cmp !== 0 ? cmp * dir : a.name.localeCompare(b.name);
      }
      const cmp = String(a[sortField] ?? '').localeCompare(String(b[sortField] ?? ''));
      return cmp !== 0 ? cmp * dir : a.name.localeCompare(b.name);
    });
  }, [enemies, search, classification, family, favOnly, sortField, sortDir, isBookmarked]);

  function toggleSort(field: SortField) {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir(field === 'hp' || field === 'level' ? 'desc' : 'asc');
    }
  }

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
                className={`filter-pill ${!favOnly && classification === c ? 'active' : ''}`}
                onClick={() => {
                  setFavOnly(false);
                  setClassification(c);
                }}
              >
                {c === 'all' ? 'All' : c === 'Monster' ? 'Regular' : c}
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

        <div style={{ marginTop: '0.85rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.65rem', fontSize: '0.86rem', color: 'var(--text-muted)' }}>
          <span>
            Showing <strong style={{ color: 'var(--text-primary)' }}>{filtered.length}</strong> of {enemies.length} entries
          </span>
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`filter-pill ${hideSpoilers ? 'active' : ''}`}
              aria-pressed={hideSpoilers}
              onClick={() => setHideSpoilers((v) => !v)}
            >
              {hideSpoilers ? 'Boss Spoilers Hidden' : 'Boss Spoilers Revealed'}
            </button>
            {(search || classification !== 'all' || family !== 'all' || favOnly) && (
              <button
                type="button"
                className="btn-ghost"
                onClick={() => {
                  setSearch('');
                  setClassification('all');
                  setFamily('all');
                  setFavOnly(false);
                }}
              >
                Reset
              </button>
            )}
            <ViewModeToggle mode={viewMode} onChange={setViewMode} />
          </div>
        </div>
      </section>

      {viewMode === 'table' ? (
        <div className="table-wrap">
          <table className="codex-table" aria-label="BD2 Bestiary table">
            <thead>
              <tr>
                {([
                  ['name', 'Enemy'],
                  ['classification', 'Class'],
                  ['family', 'Family'],
                  ['level', 'Lv'],
                  ['hp', 'HP'],
                ] as [SortField, string][]).map(([field, label]) => (
                  <th key={field}>
                    <button
                      type="button"
                      className={`th-sort-btn ${sortField === field ? 'active' : ''}`}
                      onClick={() => toggleSort(field)}
                    >
                      {label} {sortField === field ? (sortDir === 'asc' ? '▲' : '▼') : '↕'}
                    </button>
                  </th>
                ))}
                <th>Weaknesses</th>
                <th>Location</th>
                <th>★</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((enemy) => {
                const isSpoiler = hideSpoilers && enemy.classification === 'Asterisk Boss';
                const hpDisplay = enemy.hp !== undefined && enemy.hp !== null && enemy.hp !== '' ? String(enemy.hp) : '—';
                return (
                  <tr
                    key={enemy.id}
                    className="table-row-clickable"
                    style={isSpoiler ? { filter: 'blur(4px)', opacity: 0.65 } : undefined}
                    onClick={() => setSelectedEnemy(enemy)}
                  >
                    <td style={{ fontWeight: 600, whiteSpace: 'nowrap', color: 'var(--crystal)' }}>{enemy.name}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>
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
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>{enemy.family || '—'}</td>
                    <td style={{ fontFamily: 'var(--font-tech)', fontWeight: 700, whiteSpace: 'nowrap' }}>
                      {enemy.level ?? '—'}
                    </td>
                    <td style={{ fontFamily: 'var(--font-tech)', fontWeight: 700, whiteSpace: 'nowrap', color: 'var(--red)' }}>
                      {hpDisplay}
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem' }}>
                        {(enemy.weaknesses ?? []).map((w) => (
                          <span
                            key={w}
                            style={{
                              fontSize: '0.72rem',
                              padding: '0.1rem 0.4rem',
                              borderRadius: '4px',
                              background: 'var(--bg-surface-elevated)',
                              border: '1px solid var(--border-subtle)',
                              color: 'var(--crystal)',
                            }}
                          >
                            {w}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      {enemy.location || 'Excillant'}
                      {enemy.spawnCoords && (
                        <div style={{ color: 'var(--gold)', marginTop: '0.15rem' }}>
                          Pin: {enemy.spawnCoords.region} · {enemy.spawnCoords.sector}
                        </div>
                      )}
                    </td>
                    <td>
                      <BookmarkButton entityId={`bd2:enemy:${enemy.id}`} compact />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <section className="card-grid" aria-label="Bestiary cards">
          {filtered.map((enemy) => {
            const isSpoiler = hideSpoilers && enemy.classification === 'Asterisk Boss';
            const hpDisplay = enemy.hp !== undefined && enemy.hp !== null && enemy.hp !== '' ? String(enemy.hp) : '—';
            return (
              <article
                key={enemy.id}
                className="codex-card codex-card-interactive"
                style={{ cursor: 'pointer', ...(isSpoiler ? { filter: 'blur(5px)', opacity: 0.7 } : {}) }}
                onClick={() => setSelectedEnemy(enemy)}
              >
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
                      <circle cx={Math.max(8, Math.min(92, enemy.spawnCoords.x))} cy={Math.max(8, Math.min(92, enemy.spawnCoords.y))} r="10" fill="#fbbf24" fillOpacity="0.25" />
                      <circle cx={Math.max(8, Math.min(92, enemy.spawnCoords.x))} cy={Math.max(8, Math.min(92, enemy.spawnCoords.y))} r="5" fill="#fbbf24" stroke="#ffffff" strokeWidth="1.5" />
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
                </div>

                <div style={{ marginTop: 'auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.78rem', color: 'var(--crystal)' }}>Inspect Details →</span>
                  <BookmarkButton entityId={`bd2:enemy:${enemy.id}`} />
                </div>
              </article>
            );
          })}
        </section>
      )}

      <DetailModal
        isOpen={Boolean(selectedEnemy)}
        onClose={() => setSelectedEnemy(null)}
        title={selectedEnemy?.name ?? ''}
        subtitle={
          selectedEnemy
            ? `${selectedEnemy.classification} · ${selectedEnemy.family || 'Unknown'} · Lv. ${selectedEnemy.level ?? '—'}`
            : undefined
        }
        badges={
          selectedEnemy && (
            <>
              <span className="role-badge">{selectedEnemy.classification}</span>
              <span className="stat-chip" style={{ padding: '0.18rem 0.6rem' }}>
                HP: <strong style={{ color: 'var(--red)' }}>{String(selectedEnemy.hp ?? '—')}</strong>
              </span>
              {selectedEnemy.chapter && (
                <span className="stat-chip" style={{ padding: '0.18rem 0.6rem' }}>
                  {selectedEnemy.chapter}
                </span>
              )}
            </>
          )
        }
        headerAction={
          selectedEnemy && <BookmarkButton entityId={`bd2:enemy:${selectedEnemy.id}`} />
        }
      >
        {selectedEnemy && (
          <>
            {selectedEnemy.spawnCoords && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.9rem',
                  padding: '0.8rem',
                  borderRadius: '10px',
                  background: 'var(--bg-surface-elevated)',
                  border: '1px solid var(--border-subtle)',
                  flexWrap: 'wrap',
                }}
              >
                <svg
                  viewBox="0 0 100 100"
                  width={84}
                  height={84}
                  role="img"
                  aria-label={`${selectedEnemy.spawnCoords.region} spawn radar`}
                  style={{
                    flexShrink: 0,
                    borderRadius: '8px',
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
                  <circle cx={Math.max(8, Math.min(92, selectedEnemy.spawnCoords.x))} cy={Math.max(8, Math.min(92, selectedEnemy.spawnCoords.y))} r="10" fill="#fbbf24" fillOpacity="0.25" />
                  <circle cx={Math.max(8, Math.min(92, selectedEnemy.spawnCoords.x))} cy={Math.max(8, Math.min(92, selectedEnemy.spawnCoords.y))} r="5" fill="#fbbf24" stroke="#ffffff" strokeWidth="1.5" />
                </svg>
                <div style={{ flex: 1, minWidth: '180px', fontSize: '0.86rem', lineHeight: 1.45 }}>
                  <div style={{ fontWeight: 700, color: 'var(--gold)' }}>
                    Spawn Pin · {selectedEnemy.spawnCoords.region} ({selectedEnemy.spawnCoords.sector})
                  </div>
                  <div><strong>Landmark:</strong> {selectedEnemy.spawnCoords.landmark}</div>
                  <div style={{ color: 'var(--text-secondary)' }}>{selectedEnemy.spawnCoords.directions}</div>
                </div>
              </div>
            )}

            {selectedEnemy.weaknesses && selectedEnemy.weaknesses.length > 0 && (
              <div>
                <h3 style={{ fontFamily: 'var(--font-tech)', fontSize: '0.84rem', textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)', marginBottom: '0.4rem' }}>
                  Weaknesses
                </h3>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                  {selectedEnemy.weaknesses.map((w) => (
                    <span key={w} className="role-badge">{w}</span>
                  ))}
                </div>
              </div>
            )}

            <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
              {selectedEnemy.location && <div><strong>Location:</strong> {selectedEnemy.location}</div>}
              {selectedEnemy.resistances && selectedEnemy.resistances.filter((r) => r && r !== 'None').length > 0 && (
                <div><strong>Resistances:</strong> {selectedEnemy.resistances.filter((r) => r && r !== 'None').join(', ')}</div>
              )}
              {selectedEnemy.immunities && selectedEnemy.immunities.filter((i) => i && i !== 'None').length > 0 && (
                <div><strong>Immunities:</strong> {selectedEnemy.immunities.filter((i) => i && i !== 'None').join(', ')}</div>
              )}
              {selectedEnemy.drops && selectedEnemy.drops.length > 0 && (
                <div><strong>Drops:</strong> {selectedEnemy.drops.join(', ')}</div>
              )}
              {selectedEnemy.steals && selectedEnemy.steals.length > 0 && (
                <div><strong>Steals:</strong> {selectedEnemy.steals.join(', ')}</div>
              )}
              {selectedEnemy.notes && (
                <div style={{ marginTop: '0.3rem', color: 'var(--text-primary)' }}>
                  <strong>Field Notes:</strong> {selectedEnemy.notes}
                </div>
              )}
            </div>
          </>
        )}
      </DetailModal>
    </>
  );
}
