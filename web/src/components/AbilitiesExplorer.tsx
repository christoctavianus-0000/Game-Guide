'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { BookmarkButton } from '@/components/BookmarkButton';
import { useBookmarks } from '@/components/BookmarksProvider';
import { DetailModal } from '@/components/DetailModal';
import { SortIcon } from '@/components/Icons';
import { SearchInput } from '@/components/SearchInput';
import { useViewMode, ViewModeToggle } from '@/components/ViewModeToggle';
import type { Bd2AbilityRecord } from '@/lib/codex-data';

type SortKey = 'job' | 'name' | 'level' | 'type' | 'cost';

function parseCostNum(cost: string): number {
  const m = String(cost || '').match(/\d+/);
  return m ? Number(m[0]) : 0;
}

export function AbilitiesExplorer({
  abilities,
  initialQuery = '',
}: {
  abilities: Bd2AbilityRecord[];
  initialQuery?: string;
}) {
  const [viewMode, setViewMode] = useViewMode('bd2_view_abilities', 'table');
  const { isBookmarked, countByPrefix } = useBookmarks();

  const [search, setSearch] = useState(initialQuery);
  const [typeFilter, setTypeFilter] = useState<'all' | 'Command' | 'Support'>('all');
  const [jobFilter, setJobFilter] = useState('all');
  const [favOnly, setFavOnly] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>('job');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [selectedAbility, setSelectedAbility] = useState<Bd2AbilityRecord | null>(null);

  const favCount = countByPrefix('bd2:ability:');

  const jobs = useMemo(() => {
    const names = Array.from(new Set(abilities.map((a) => a.job).filter(Boolean)));
    return names.sort((a, b) => a.localeCompare(b));
  }, [abilities]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = abilities.filter((ab) => {
      if (favOnly && !isBookmarked(`bd2:ability:${ab.id}`)) return false;
      if (typeFilter !== 'all' && ab.type !== typeFilter) return false;
      if (jobFilter !== 'all' && ab.job !== jobFilter) return false;
      if (!q) return true;
      return `${ab.name} ${ab.job} ${ab.effect} ${ab.cost}`.toLowerCase().includes(q);
    });

    const dir = sortDir === 'asc' ? 1 : -1;
    return [...list].sort((a, b) => {
      if (sortKey === 'level') {
        const cmp = (Number(a.level) || 0) - (Number(b.level) || 0);
        return cmp !== 0 ? cmp * dir : a.name.localeCompare(b.name);
      }
      if (sortKey === 'cost') {
        const cmp = parseCostNum(a.cost) - parseCostNum(b.cost);
        return cmp !== 0 ? cmp * dir : a.name.localeCompare(b.name);
      }
      const cmp = String(a[sortKey] ?? '').localeCompare(String(b[sortKey] ?? ''));
      return cmp !== 0 ? cmp * dir : a.name.localeCompare(b.name);
    });
  }, [abilities, search, typeFilter, jobFilter, favOnly, sortKey, sortDir, isBookmarked]);

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  }

  return (
    <>
      <section className="filter-card" aria-label="Filter Bravely Default II abilities">
        <div className="filter-grid filter-grid-3">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search ability name, job, cost, or effect..."
            ariaLabel="Search abilities"
          />

          <select
            className="search-input"
            style={{ paddingLeft: '0.85rem' }}
            value={jobFilter}
            onChange={(e) => setJobFilter(e.target.value)}
            aria-label="Filter by job"
          >
            <option value="all">All Jobs ({jobs.length})</option>
            {jobs.map((j) => (
              <option key={j} value={j}>
                {j}
              </option>
            ))}
          </select>

          <div className="filter-pills" role="group" aria-label="Filter by ability type">
            {(['all', 'Command', 'Support'] as const).map((t) => (
              <button
                key={t}
                type="button"
                className={`filter-pill ${typeFilter === t ? 'active' : ''}`}
                aria-pressed={typeFilter === t}
                onClick={() => setTypeFilter(t)}
              >
                {t === 'all' ? 'All Types' : t === 'Support' ? 'Support (Passive)' : 'Command'}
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
            Showing <strong style={{ color: 'var(--text-primary)' }}>{filtered.length}</strong> of {abilities.length} abilities
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
            {(search || typeFilter !== 'all' || jobFilter !== 'all' || favOnly) && (
              <button
                type="button"
                className="btn-ghost"
                onClick={() => {
                  setSearch('');
                  setTypeFilter('all');
                  setJobFilter('all');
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
        <div className="codex-card" style={{ textAlign: 'center', padding: '2rem', alignItems: 'center' }}>
          <p style={{ color: 'var(--text-muted)' }}>No abilities match your current filters.</p>
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              setSearch('');
              setTypeFilter('all');
              setJobFilter('all');
              setFavOnly(false);
            }}
          >
            Reset filters
          </button>
        </div>
      ) : viewMode === 'table' ? (
        <div className="table-wrap">
          <table className="codex-table">
            <thead>
              <tr>
                {([
                  ['name', 'Ability'],
                  ['job', 'Job'],
                  ['level', 'Lv'],
                  ['type', 'Type'],
                  ['cost', 'Cost'],
                ] as [SortKey, string][]).map(([key, label]) => (
                  <th key={key}>
                    <button
                      type="button"
                      className={`th-sort-btn ${sortKey === key ? 'active' : ''}`}
                      onClick={() => toggleSort(key)}
                    >
                      {label} <SortIcon dir={sortKey === key ? sortDir : null} />
                    </button>
                  </th>
                ))}
                <th>Effect</th>
                <th>★</th>
              </tr>
            </thead>
            <tbody>
              {filtered.slice(0, 400).map((ab) => (
                <tr
                  key={ab.id}
                  id={`ability-${ab.id}`}
                  className="table-row-clickable"
                  tabIndex={0}
                  onClick={() => setSelectedAbility(ab)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedAbility(ab);
                    }
                  }}
                >
                  <td style={{ fontWeight: 600, whiteSpace: 'nowrap', color: 'var(--crystal)' }}>{ab.name}</td>
                  <td style={{ whiteSpace: 'nowrap' }} onClick={(e) => e.stopPropagation()}>
                    <Link href={`/bd2/jobs/${encodeURIComponent(ab.jobId)}`} style={{ color: 'var(--crystal)', fontWeight: 600 }}>
                      {ab.job}
                    </Link>
                  </td>
                  <td style={{ fontFamily: 'var(--font-tech)', fontWeight: 700, whiteSpace: 'nowrap' }}>
                    Lv. {ab.level}
                  </td>
                  <td>
                    <span
                      className="role-badge"
                      style={
                        ab.type === 'Support'
                          ? { borderColor: 'var(--border-gold)', color: 'var(--gold)', background: 'var(--gold-soft)' }
                          : undefined
                      }
                    >
                      {ab.type}
                    </span>
                  </td>
                  <td style={{ whiteSpace: 'nowrap', color: 'var(--text-muted)' }}>{ab.cost || 'Free'}</td>
                  <td style={{ color: 'var(--text-secondary)' }}>{ab.effect || ab.description || '—'}</td>
                  <td>
                    <BookmarkButton entityId={`bd2:ability:${ab.id}`} compact />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <section className="card-grid" aria-label="BD2 abilities grid">
          {filtered.slice(0, 400).map((ab) => (
            <article
              key={ab.id}
              className="codex-card codex-card-interactive"
              style={{ cursor: 'pointer' }}
              tabIndex={0}
              onClick={() => setSelectedAbility(ab)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSelectedAbility(ab);
                }
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                <div>
                  <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.12rem' }}>{ab.name}</h2>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    {ab.job} · Lv. {ab.level} · Cost: <strong style={{ color: 'var(--text-primary)' }}>{ab.cost || 'Free'}</strong>
                  </p>
                </div>
                <span
                  className="role-badge"
                  style={
                    ab.type === 'Support'
                      ? { borderColor: 'var(--border-gold)', color: 'var(--gold)', background: 'var(--gold-soft)' }
                      : undefined
                  }
                >
                  {ab.type}
                </span>
              </div>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                {ab.effect || ab.description || '—'}
              </p>
              <div style={{ marginTop: 'auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }} onClick={(e) => e.stopPropagation()}>
                <Link href={`/bd2/jobs/${encodeURIComponent(ab.jobId)}`} className="btn-ghost" style={{ padding: '0.28rem 0.65rem', fontSize: '0.78rem' }}>
                  {ab.job} →
                </Link>
                <BookmarkButton entityId={`bd2:ability:${ab.id}`} />
              </div>
            </article>
          ))}
        </section>
      )}

      {filtered.length > 400 && (
        <p style={{ marginTop: '0.85rem', textAlign: 'center', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
          Showing first 400 of {filtered.length} matching abilities. Narrow your search or filter by job to see the rest.
        </p>
      )}

      <DetailModal
        isOpen={Boolean(selectedAbility)}
        onClose={() => setSelectedAbility(null)}
        title={selectedAbility?.name ?? ''}
        subtitle={
          selectedAbility
            ? `${selectedAbility.job} · Job Level ${selectedAbility.level} · Cost: ${selectedAbility.cost || 'Free'}`
            : undefined
        }
        badges={
          selectedAbility && (
            <>
              <span className="role-badge">{selectedAbility.type}</span>
              <Link
                href={`/bd2/jobs/${encodeURIComponent(selectedAbility.jobId)}`}
                className="role-badge"
                style={{ borderColor: 'var(--border-gold)', color: 'var(--gold)', background: 'var(--gold-soft)' }}
              >
                Open {selectedAbility.job} →
              </Link>
            </>
          )
        }
        headerAction={
          selectedAbility && <BookmarkButton entityId={`bd2:ability:${selectedAbility.id}`} />
        }
      >
        {selectedAbility && (
          <p style={{ fontSize: '0.96rem', color: 'var(--text-primary)' }}>
            {selectedAbility.effect || selectedAbility.description || 'No description available.'}
          </p>
        )}
      </DetailModal>
    </>
  );
}
