'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { SearchInput } from '@/components/SearchInput';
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
  const [search, setSearch] = useState(initialQuery);
  const [typeFilter, setTypeFilter] = useState<'all' | 'Command' | 'Support'>('all');
  const [jobFilter, setJobFilter] = useState('all');
  const [sortKey, setSortKey] = useState<SortKey>('job');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  const jobs = useMemo(() => {
    const names = Array.from(new Set(abilities.map((a) => a.job).filter(Boolean)));
    return names.sort((a, b) => a.localeCompare(b));
  }, [abilities]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = abilities.filter((ab) => {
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
  }, [abilities, search, typeFilter, jobFilter, sortKey, sortDir]);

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
        <div className="filter-grid" style={{ gridTemplateColumns: 'minmax(200px, 1fr) minmax(180px, 220px) auto' }}>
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
                onClick={() => setTypeFilter(t)}
              >
                {t === 'all' ? 'All Types' : t === 'Support' ? 'Support (Passive)' : 'Command'}
              </button>
            ))}
          </div>
        </div>

        <div style={{ marginTop: '0.85rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.86rem', color: 'var(--text-muted)' }}>
          <span>
            Showing <strong style={{ color: 'var(--text-primary)' }}>{filtered.length}</strong> of {abilities.length} abilities
          </span>
          {(search || typeFilter !== 'all' || jobFilter !== 'all') && (
            <button
              type="button"
              className="btn-ghost"
              onClick={() => {
                setSearch('');
                setTypeFilter('all');
                setJobFilter('all');
              }}
            >
              Reset Filters
            </button>
          )}
        </div>
      </section>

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
                    onClick={() => toggleSort(key)}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: sortKey === key ? 'var(--crystal)' : 'inherit',
                      font: 'inherit',
                      textTransform: 'inherit',
                      letterSpacing: 'inherit',
                      cursor: 'pointer',
                    }}
                  >
                    {label} {sortKey === key ? (sortDir === 'asc' ? '▲' : '▼') : '↕'}
                  </button>
                </th>
              ))}
              <th>Effect</th>
            </tr>
          </thead>
          <tbody>
            {filtered.slice(0, 400).map((ab) => (
              <tr key={ab.id} id={`ability-${ab.id}`}>
                <td style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>{ab.name}</td>
                <td style={{ whiteSpace: 'nowrap' }}>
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
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
