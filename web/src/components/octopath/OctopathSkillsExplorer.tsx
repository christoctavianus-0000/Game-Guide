'use client';

import { useMemo, useState } from 'react';
import { BookmarkButton } from '@/components/BookmarkButton';
import { SearchInput } from '@/components/SearchInput';
import type { OctopathSkillRecord } from '@/lib/octopath-data';

const CATEGORIES = ['all', 'Physical', 'Elemental', 'Support', 'Passive'] as const;
const PAGE_SIZE = 60;

export function OctopathSkillsExplorer({
  skills,
  initialQuery = '',
}: {
  skills: OctopathSkillRecord[];
  initialQuery?: string;
}) {
  const [search, setSearch] = useState(initialQuery);
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('all');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return skills.filter((s) => {
      if (category !== 'all' && s.category !== category) return false;
      if (!q) return true;
      const ailments = (s.ailments ?? []).map((a) => a.name).join(' ');
      return `${s.name} ${s.category} ${s.subType ?? ''} ${s.target ?? ''} ${s.detail} ${ailments}`
        .toLowerCase()
        .includes(q);
    });
  }, [skills, search, category]);

  const visible = filtered.slice(0, visibleCount);

  return (
    <>
      <section className="filter-card" aria-label="Filter Octopath skills">
        <div className="filter-grid">
          <SearchInput
            value={search}
            onChange={(v) => {
              setSearch(v);
              setVisibleCount(PAGE_SIZE);
            }}
            placeholder="Search skill name, ailment, element, or effect..."
            ariaLabel="Search Octopath skills"
          />

          <div className="filter-pills" role="group" aria-label="Filter by skill category">
            {CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                className={`filter-pill ${category === c ? 'active' : ''}`}
                onClick={() => {
                  setCategory(c);
                  setVisibleCount(PAGE_SIZE);
                }}
              >
                {c === 'all' ? 'All Skills' : c}
              </button>
            ))}
          </div>
        </div>

        <div style={{ marginTop: '0.85rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.86rem', color: 'var(--text-muted)' }}>
          <span>
            Showing <strong style={{ color: 'var(--text-primary)' }}>{visible.length}</strong> of {filtered.length} matching skills ({skills.length} total)
          </span>
          {(search || category !== 'all') && (
            <button
              type="button"
              className="btn-ghost"
              onClick={() => {
                setSearch('');
                setCategory('all');
                setVisibleCount(PAGE_SIZE);
              }}
            >
              Reset
            </button>
          )}
        </div>
      </section>

      <section className="card-grid" aria-label="Octopath skills list">
        {visible.map((s) => (
          <article key={s.id} className="codex-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
              <div>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.12rem' }}>{s.name}</h2>
                <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  {s.subType || s.category} · Target: <strong style={{ color: 'var(--text-primary)' }}>{s.target || '—'}</strong>
                </p>
              </div>
              <span
                className="role-badge"
                style={
                  s.category === 'Passive' || s.category === 'Support'
                    ? { borderColor: 'var(--border-gold)', color: 'var(--gold)', background: 'var(--gold-soft)' }
                    : undefined
                }
              >
                {s.category}
              </span>
            </div>

            <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>{s.detail || '—'}</p>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', fontSize: '0.76rem' }}>
              {s.sp !== null && s.sp !== undefined && String(s.sp) !== '' && Number(s.sp) > 0 && (
                <span className="stat-chip" style={{ padding: '0.18rem 0.55rem' }}>
                  SP: <strong>{String(s.sp)}</strong>
                </span>
              )}
              {s.turns && (
                <span className="stat-chip" style={{ padding: '0.18rem 0.55rem' }}>
                  Turns: <strong>{s.turns}</strong>
                </span>
              )}
              {s.ratios && s.ratios.some((r) => r > 0) && (
                <span className="stat-chip" style={{ padding: '0.18rem 0.55rem' }}>
                  Ratios: <strong>{s.ratios.join(' / ')}</strong>
                </span>
              )}
              {s.hits && s.hits.some((h) => h > 0) && (
                <span className="stat-chip" style={{ padding: '0.18rem 0.55rem' }}>
                  Hits: <strong>{s.hits.join(' / ')}</strong>
                </span>
              )}
            </div>

            {s.ailments && s.ailments.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem' }}>
                {s.ailments.map((a, i) => (
                  <span key={`${a.name}-${i}`} className="role-badge" style={{ textTransform: 'none' }}>
                    {a.name}{a.efficacy ? ` (${a.efficacy}%)` : ''}
                  </span>
                ))}
              </div>
            )}

            <div style={{ marginTop: 'auto' }}>
              <BookmarkButton entityId={`octopath:skill:${s.id}`} />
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
            Load More Skills ({filtered.length - visible.length} remaining)
          </button>
        </div>
      )}
    </>
  );
}
