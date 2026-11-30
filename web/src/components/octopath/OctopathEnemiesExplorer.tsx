'use client';

import { useMemo, useState } from 'react';
import { BookmarkButton } from '@/components/BookmarkButton';
import { SearchInput } from '@/components/SearchInput';
import type { OctopathEnemyRecord } from '@/lib/octopath-data';

const TYPES = ['all', 'Boss', 'Elite', 'Rare', 'Arena', 'Sidequest', 'Regular'] as const;
const PAGE_SIZE = 60;

export function OctopathEnemiesExplorer({
  enemies,
  initialQuery = '',
}: {
  enemies: OctopathEnemyRecord[];
  initialQuery?: string;
}) {
  const [search, setSearch] = useState(initialQuery);
  const [typeFilter, setTypeFilter] = useState<(typeof TYPES)[number]>('all');
  const [area, setArea] = useState('all');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const areas = useMemo(() => {
    return Array.from(new Set(enemies.map((e) => e.area).filter((v): v is string => Boolean(v)))).sort();
  }, [enemies]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enemies.filter((e) => {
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
  }, [enemies, search, typeFilter, area]);

  const visible = filtered.slice(0, visibleCount);

  return (
    <>
      <section className="filter-card" aria-label="Filter Octopath enemies">
        <div
          className="filter-grid"
          style={{ gridTemplateColumns: 'minmax(200px, 1fr) minmax(150px, 210px)' }}
        >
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
        </div>

        <div className="filter-pills" style={{ marginTop: '0.85rem' }} role="group" aria-label="Filter by enemy classification">
          {TYPES.map((t) => (
            <button
              key={t}
              type="button"
              className={`filter-pill ${typeFilter === t ? 'active' : ''}`}
              onClick={() => {
                setTypeFilter(t);
                setVisibleCount(PAGE_SIZE);
              }}
            >
              {t === 'all' ? 'All Foes' : t}
            </button>
          ))}
        </div>

        <div style={{ marginTop: '0.85rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.86rem', color: 'var(--text-muted)' }}>
          <span>
            Showing <strong style={{ color: 'var(--text-primary)' }}>{visible.length}</strong> of {filtered.length} matching entries ({enemies.length} total)
          </span>
          {(search || typeFilter !== 'all' || area !== 'all') && (
            <button
              type="button"
              className="btn-ghost"
              onClick={() => {
                setSearch('');
                setTypeFilter('all');
                setArea('all');
                setVisibleCount(PAGE_SIZE);
              }}
            >
              Reset
            </button>
          )}
        </div>
      </section>

      <section className="card-grid" aria-label="Octopath enemies list">
        {visible.map((e) => (
          <article key={e.id} className="codex-card">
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
              {e.immunities && e.immunities !== 'none' && <span>Immunities: {e.immunities}</span>}
            </div>

            <div style={{ marginTop: 'auto' }}>
              <BookmarkButton entityId={`octopath:enemy:${e.id}`} />
            </div>
          </article>
        ))}
      </section>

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
    </>
  );
}
