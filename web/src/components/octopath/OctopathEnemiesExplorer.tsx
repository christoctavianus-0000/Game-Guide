'use client';

import { useMemo, useState } from 'react';
import { BookmarkButton } from '@/components/BookmarkButton';
import { useBookmarks } from '@/components/BookmarksProvider';
import { DetailModal } from '@/components/DetailModal';
import { SortIcon } from '@/components/Icons';
import { SearchInput } from '@/components/SearchInput';
import { useViewMode, ViewModeToggle } from '@/components/ViewModeToggle';
import type { OctopathEnemyRecord } from '@/lib/octopath-data';

const TYPES = ['all', 'Boss', 'Elite', 'Rare', 'Arena', 'Sidequest', 'Regular'] as const;
const PAGE_SIZE = 60;

type SortField = 'name' | 'type' | 'level' | 'hp' | 'shields' | 'area';

export function OctopathEnemiesExplorer({
  enemies,
  initialQuery = '',
}: {
  enemies: OctopathEnemyRecord[];
  initialQuery?: string;
}) {
  const [viewMode, setViewMode] = useViewMode('octopath_view_enemies', 'table');
  const { isBookmarked, countByPrefix } = useBookmarks();

  const [search, setSearch] = useState(initialQuery);
  const [typeFilter, setTypeFilter] = useState<(typeof TYPES)[number]>('all');
  const [area, setArea] = useState('all');
  const [favOnly, setFavOnly] = useState(false);
  const [sortField, setSortField] = useState<SortField>('level');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [selectedEnemy, setSelectedEnemy] = useState<OctopathEnemyRecord | null>(null);

  const favCount = countByPrefix('octopath:enemy:');

  const areas = useMemo(() => {
    return Array.from(new Set(enemies.map((e) => e.area).filter((v): v is string => Boolean(v)))).sort();
  }, [enemies]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = enemies.filter((e) => {
      if (favOnly && !isBookmarked(`octopath:enemy:${e.id}`)) return false;
      if (typeFilter !== 'all' && e.type !== typeFilter) return false;
      if (area !== 'all' && e.area !== area) return false;
      if (!q) return true;
      return [
        e.name,
        e.type,
        e.area,
        e.subArea,
        ...(e.weaknesses ?? []),
        e.steal,
        e.drop,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });

    const dir = sortDir === 'asc' ? 1 : -1;
    return [...list].sort((a, b) => {
      if (sortField === 'level' || sortField === 'hp' || sortField === 'shields') {
        const va = Number(a[sortField] ?? 0) || 0;
        const vb = Number(b[sortField] ?? 0) || 0;
        return va !== vb ? (va - vb) * dir : a.name.localeCompare(b.name);
      }
      const cmp = String(a[sortField] ?? '').localeCompare(String(b[sortField] ?? ''));
      return cmp !== 0 ? cmp * dir : a.name.localeCompare(b.name);
    });
  }, [enemies, search, typeFilter, area, favOnly, sortField, sortDir, isBookmarked]);

  const visible = filtered.slice(0, visibleCount);

  function toggleSort(field: SortField) {
    setVisibleCount(PAGE_SIZE);
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir(field === 'hp' || field === 'shields' ? 'desc' : 'asc');
    }
  }

  return (
    <>
      <section className="filter-card" aria-label="Filter Octopath enemies">
        <div className="filter-grid filter-grid-3">
          <SearchInput
            value={search}
            onChange={(v) => {
              setSearch(v);
              setVisibleCount(PAGE_SIZE);
            }}
            placeholder="Search enemy, weakness, area, steal, or drop..."
            ariaLabel="Search Octopath enemies"
          />

          <select
            className="search-input"
            style={{ paddingLeft: '0.85rem' }}
            value={area}
            onChange={(e) => {
              setArea(e.target.value);
              setVisibleCount(PAGE_SIZE);
            }}
            aria-label="Filter enemies by region"
          >
            <option value="all">All Regions ({areas.length})</option>
            {areas.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>

          <button
            type="button"
            className={`filter-pill ${favOnly ? 'active' : ''}`}
            aria-pressed={favOnly}
            onClick={() => {
              setFavOnly((v) => !v);
              setVisibleCount(PAGE_SIZE);
            }}
          >
            ★ Bookmarks ({favCount})
          </button>
        </div>

        <div className="filter-pills" style={{ marginTop: '0.85rem' }} role="group" aria-label="Filter by enemy classification">
          {TYPES.map((t) => (
            <button
              key={t}
              type="button"
              className={`filter-pill ${typeFilter === t ? 'active' : ''}`}
              aria-pressed={typeFilter === t}
              onClick={() => {
                setTypeFilter(t);
                setVisibleCount(PAGE_SIZE);
              }}
            >
              {t === 'all' ? 'All Foes' : t}
            </button>
          ))}
        </div>

        <div style={{ marginTop: '0.85rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.65rem', fontSize: '0.86rem', color: 'var(--text-muted)' }}>
          <span>
            Showing <strong style={{ color: 'var(--text-primary)' }}>{visible.length}</strong> of {filtered.length} matching entries ({enemies.length} total)
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
            {(search || typeFilter !== 'all' || area !== 'all' || favOnly) && (
              <button
                type="button"
                className="btn-ghost"
                onClick={() => {
                  setSearch('');
                  setTypeFilter('all');
                  setArea('all');
                  setFavOnly(false);
                  setVisibleCount(PAGE_SIZE);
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
          <p style={{ color: 'var(--text-secondary)', marginBottom: '0.75rem' }}>No enemies match your active filters.</p>
          <button
            type="button"
            className="btn-primary"
            style={{ alignSelf: 'center' }}
            onClick={() => {
              setSearch('');
              setTypeFilter('all');
              setArea('all');
              setFavOnly(false);
              setVisibleCount(PAGE_SIZE);
            }}
          >
            Reset filters
          </button>
        </div>
      ) : viewMode === 'table' ? (
        <div className="table-wrap">
          <table className="codex-table" aria-label="Octopath enemies table">
            <thead>
              <tr>
                {([
                  ['name', 'Enemy'],
                  ['type', 'Type'],
                  ['level', 'Lv'],
                  ['hp', 'HP'],
                  ['shields', 'Shields'],
                ] as [SortField, string][]).map(([field, label]) => (
                  <th key={field}>
                    <button
                      type="button"
                      className={`th-sort-btn ${sortField === field ? 'active' : ''}`}
                      onClick={() => toggleSort(field)}
                    >
                      {label} <SortIcon dir={sortField === field ? sortDir : null} />
                    </button>
                  </th>
                ))}
                <th>Weaknesses</th>
                <th>
                  <button
                    type="button"
                    className={`th-sort-btn ${sortField === 'area' ? 'active' : ''}`}
                    onClick={() => toggleSort('area')}
                  >
                    Region <SortIcon dir={sortField === 'area' ? sortDir : null} />
                  </button>
                </th>
                <th>Steal / Drop</th>
                <th>★</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((e) => (
                <tr
                  key={e.id}
                  className="table-row-clickable"
                  tabIndex={0}
                  onClick={() => setSelectedEnemy(e)}
                  onKeyDown={(ev) => {
                    if (ev.key === 'Enter' || ev.key === ' ') {
                      ev.preventDefault();
                      setSelectedEnemy(e);
                    }
                  }}
                >
                  <td style={{ fontWeight: 600, whiteSpace: 'nowrap', color: 'var(--crystal)' }}>{e.name}</td>
                  <td>
                    <span
                      className="role-badge"
                      style={
                        e.type === 'Boss' || e.type === 'Elite' || e.type === 'Arena'
                          ? { borderColor: 'var(--border-gold)', color: 'var(--gold)', background: 'var(--gold-soft)' }
                          : undefined
                      }
                    >
                      {e.type}
                    </span>
                  </td>
                  <td style={{ fontFamily: 'var(--font-tech)', fontWeight: 700, whiteSpace: 'nowrap' }}>
                    {e.level ?? '—'}
                  </td>
                  <td style={{ fontFamily: 'var(--font-tech)', fontWeight: 700, whiteSpace: 'nowrap', color: 'var(--red)' }}>
                    {e.hp ? Number(e.hp).toLocaleString() : '—'}
                  </td>
                  <td style={{ fontFamily: 'var(--font-tech)', fontWeight: 700, color: 'var(--gold)' }}>
                    {e.shields ?? '—'}
                  </td>
                  <td>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem' }}>
                      {(e.weaknesses ?? []).map((w) => (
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
                  <td style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    {e.area}{e.subArea ? ` · ${e.subArea}` : ''}
                  </td>
                  <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    {e.steal && e.steal !== 'none' && <div>Steal: {e.steal}</div>}
                    {e.drop && e.drop !== 'none' && <div>Drop: {e.drop}</div>}
                  </td>
                  <td>
                    <BookmarkButton entityId={`octopath:enemy:${e.id}`} compact />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <section className="card-grid" aria-label="Octopath enemies grid">
          {visible.map((e) => (
            <article
              key={e.id}
              className="codex-card codex-card-interactive"
              tabIndex={0}
              style={{ cursor: 'pointer' }}
              onClick={() => setSelectedEnemy(e)}
              onKeyDown={(ev) => {
                if (ev.key === 'Enter' || ev.key === ' ') {
                  ev.preventDefault();
                  setSelectedEnemy(e);
                }
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                <div>
                  <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.12rem' }}>{e.name}</h2>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    Lv. {e.level ?? '—'} · HP <strong style={{ color: 'var(--text-primary)' }}>{e.hp ? Number(e.hp).toLocaleString() : '—'}</strong> · Shields <strong style={{ color: 'var(--gold)' }}>{e.shields ?? '—'}</strong>
                  </p>
                </div>
                <span
                  className="role-badge"
                  style={
                    e.type === 'Boss' || e.type === 'Elite' || e.type === 'Arena'
                      ? { borderColor: 'var(--border-gold)', color: 'var(--gold)', background: 'var(--gold-soft)' }
                      : undefined
                  }
                >
                  {e.type}
                </span>
              </div>

              {(e.area || e.subArea) && (
                <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                  {e.area}{e.subArea ? ` · ${e.subArea}` : ''}
                </p>
              )}

              {e.weaknesses && e.weaknesses.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem' }}>
                  {e.weaknesses.map((w) => (
                    <span
                      key={w}
                      style={{
                        fontSize: '0.74rem',
                        padding: '0.12rem 0.45rem',
                        borderRadius: '5px',
                        background: 'var(--bg-surface-elevated)',
                        border: '1px solid var(--border-subtle)',
                        color: 'var(--crystal)',
                      }}
                    >
                      {w}
                    </span>
                  ))}
                </div>
              )}

              <div style={{ fontSize: '0.79rem', color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                <span>EXP {e.exp ?? 0} · JP {e.jp ?? 0} · Leaves {e.leaves ?? 0}</span>
                {e.steal && e.steal !== 'none' && <span>Steal: <strong style={{ color: 'var(--text-primary)' }}>{e.steal}</strong></span>}
                {e.drop && e.drop !== 'none' && <span>Drop: <strong style={{ color: 'var(--text-primary)' }}>{e.drop}</strong></span>}
              </div>

              <div style={{ marginTop: 'auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.78rem', color: 'var(--crystal)' }}>Inspect Stats &amp; Skills →</span>
                <BookmarkButton entityId={`octopath:enemy:${e.id}`} />
              </div>
            </article>
          ))}
        </section>
      )}

      {visible.length < filtered.length && (
        <div style={{ marginTop: '1.5rem', textAlign: 'center' }}>
          <button
            type="button"
            className="btn-primary"
            onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
          >
            Load More Enemies ({filtered.length - visible.length} remaining)
          </button>
        </div>
      )}

      <DetailModal
        isOpen={Boolean(selectedEnemy)}
        onClose={() => setSelectedEnemy(null)}
        title={selectedEnemy?.name ?? ''}
        subtitle={
          selectedEnemy
            ? `${selectedEnemy.area ?? 'Orsterra'}${selectedEnemy.subArea ? ` · ${selectedEnemy.subArea}` : ''} · Lv. ${selectedEnemy.level ?? '—'}`
            : undefined
        }
        badges={
          selectedEnemy && (
            <>
              <span className="role-badge">{selectedEnemy.type}</span>
              <span className="stat-chip" style={{ padding: '0.18rem 0.6rem' }}>
                HP: <strong>{selectedEnemy.hp ? Number(selectedEnemy.hp).toLocaleString() : '—'}</strong>
              </span>
              <span className="stat-chip" style={{ padding: '0.18rem 0.6rem' }}>
                Shields: <strong style={{ color: 'var(--gold)' }}>{selectedEnemy.shields ?? '—'}</strong>
              </span>
            </>
          )
        }
        headerAction={
          selectedEnemy && <BookmarkButton entityId={`octopath:enemy:${selectedEnemy.id}`} />
        }
      >
        {selectedEnemy && (
          <>
            <div className="aptitude-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))' }}>
              <div className="aptitude-cell"><span>PATK</span><strong>{selectedEnemy.patk ?? '—'}</strong></div>
              <div className="aptitude-cell"><span>PDEF</span><strong>{selectedEnemy.pdef ?? '—'}</strong></div>
              <div className="aptitude-cell"><span>MATK</span><strong>{selectedEnemy.matk ?? '—'}</strong></div>
              <div className="aptitude-cell"><span>MDEF</span><strong>{selectedEnemy.mdef ?? '—'}</strong></div>
              <div className="aptitude-cell"><span>SPD</span><strong>{selectedEnemy.speed ?? '—'}</strong></div>
              <div className="aptitude-cell"><span>EXP</span><strong>{selectedEnemy.exp ?? 0}</strong></div>
              <div className="aptitude-cell"><span>JP</span><strong>{selectedEnemy.jp ?? 0}</strong></div>
              <div className="aptitude-cell"><span>Leaves</span><strong style={{ color: 'var(--gold)' }}>{selectedEnemy.leaves ?? 0}</strong></div>
            </div>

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

            <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              {selectedEnemy.steal && selectedEnemy.steal !== 'none' && (
                <div><strong>Steal:</strong> {selectedEnemy.steal}</div>
              )}
              {selectedEnemy.drop && selectedEnemy.drop !== 'none' && (
                <div><strong>Drop:</strong> {selectedEnemy.drop}</div>
              )}
              {selectedEnemy.immunities && selectedEnemy.immunities !== 'none' && (
                <div><strong>Immunities:</strong> {selectedEnemy.immunities}</div>
              )}
            </div>

            {selectedEnemy.skills && selectedEnemy.skills.length > 0 && (
              <div>
                <h3 style={{ fontFamily: 'var(--font-tech)', fontSize: '0.84rem', textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)', marginBottom: '0.4rem' }}>
                  Enemy Skill Kit ({selectedEnemy.skills.length})
                </h3>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                  {selectedEnemy.skills.map((sk, idx) => (
                    <span key={`${sk.name}-${idx}`} className="stat-chip" style={{ padding: '0.2rem 0.55rem' }}>
                      {sk.name}{sk.type ? ` (${sk.type})` : ''}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </DetailModal>
    </>
  );
}
