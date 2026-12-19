'use client';

import { useMemo, useState } from 'react';
import { BookmarkButton } from '@/components/BookmarkButton';
import { useBookmarks } from '@/components/BookmarksProvider';
import { DetailModal } from '@/components/DetailModal';
import { SortIcon, StarIcon } from '@/components/Icons';
import { SearchInput } from '@/components/SearchInput';
import { useViewMode, ViewModeToggle } from '@/components/ViewModeToggle';
import type { OctopathSkillRecord } from '@/lib/octopath-data';

const CATEGORIES = [
  { key: 'All', label: 'All Skills', icon: '/assets/octopath/ui/cat-all.svg' },
  { key: 'Physical', label: 'Physical', icon: '/assets/octopath/ui/cat-physical.svg' },
  { key: 'Elemental', label: 'Elemental', icon: '/assets/octopath/ui/cat-elemental.svg' },
  { key: 'Support', label: 'Support', icon: '/assets/octopath/ui/cat-support.svg' },
  { key: 'Passive', label: 'Passive', icon: '/assets/octopath/icons/icon_passive.png' },
] as const;

const TARGETS = [
  'all',
  'Single Foe',
  'All Foes',
  'Random Foes',
  'Single Ally',
  'All Allies',
  'Self',
  'Front/Back Row',
] as const;

const SP_TIERS = [
  { value: 'all', label: 'Any SP' },
  { value: '0', label: '0 SP (Free / Passive)' },
  { value: '1-15', label: '1 – 15 SP (Low)' },
  { value: '16-30', label: '16 – 30 SP (Mid)' },
  { value: '31+', label: '31+ SP (High)' },
] as const;

type SortField = 'name' | 'category' | 'sp' | 'target' | 'potency';

const PAGE_SIZE = 60;

function maxPotency(skill: OctopathSkillRecord): number {
  if (!Array.isArray(skill.ratios) || skill.ratios.length === 0) return 0;
  return Math.max(...skill.ratios.map((n) => Number(n) || 0));
}

function catClass(category: string): string {
  switch (category) {
    case 'Physical':
      return 'octo-cat-physical';
    case 'Elemental':
      return 'octo-cat-elemental';
    case 'Support':
      return 'octo-cat-support';
    case 'Passive':
      return 'octo-cat-passive';
    default:
      return '';
  }
}

export function OctopathSkillsExplorer({
  skills,
  initialQuery = '',
}: {
  skills: OctopathSkillRecord[];
  initialQuery?: string;
}) {
  const [viewMode, setViewMode] = useViewMode('octopath_view_skills', 'table');
  const { isBookmarked, countByPrefix } = useBookmarks();

  const [search, setSearch] = useState(initialQuery);
  const [category, setCategory] = useState<string>('All');
  const [subType, setSubType] = useState<string>('all');
  const [targetFilter, setTargetFilter] = useState<string>('all');
  const [spFilter, setSpFilter] = useState<string>('all');
  const [favOnly, setFavOnly] = useState(false);
  const [sortField, setSortField] = useState<SortField>('name');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [selectedSkill, setSelectedSkill] = useState<OctopathSkillRecord | null>(null);

  const favCount = countByPrefix('octopath:skill:');

  const catCounts = useMemo(() => {
    const counts: Record<string, number> = { All: skills.length };
    for (const s of skills) {
      counts[s.category] = (counts[s.category] ?? 0) + 1;
    }
    return counts;
  }, [skills]);

  const subTypes = useMemo(() => {
    const pool = category === 'All' ? skills : skills.filter((s) => s.category === category);
    return Array.from(new Set(pool.map((s) => s.subType).filter((v): v is string => Boolean(v)))).sort();
  }, [skills, category]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = skills.filter((s) => {
      if (favOnly && !isBookmarked(`octopath:skill:${s.id}`)) return false;
      if (category !== 'All' && s.category !== category) return false;
      if (subType !== 'all' && s.subType !== subType) return false;
      if (targetFilter !== 'all' && (s.target ?? '') !== targetFilter) return false;

      if (spFilter !== 'all') {
        const sp = Number(s.sp ?? 0) || 0;
        if (spFilter === '0' && sp !== 0) return false;
        if (spFilter === '1-15' && (sp < 1 || sp > 15)) return false;
        if (spFilter === '16-30' && (sp < 16 || sp > 30)) return false;
        if (spFilter === '31+' && sp < 31) return false;
      }

      if (!q) return true;
      const ailments = (s.ailments ?? []).map((a) => a.name).join(' ');
      return `${s.name} ${s.category} ${s.subType ?? ''} ${s.target ?? ''} ${s.detail} ${ailments}`
        .toLowerCase()
        .includes(q);
    });

    const dir = sortDir === 'asc' ? 1 : -1;
    return [...list].sort((a, b) => {
      if (sortField === 'sp') {
        const cmp = (Number(a.sp) || 0) - (Number(b.sp) || 0);
        return cmp !== 0 ? cmp * dir : a.name.localeCompare(b.name);
      }
      if (sortField === 'potency') {
        const cmp = maxPotency(a) - maxPotency(b);
        return cmp !== 0 ? cmp * dir : a.name.localeCompare(b.name);
      }
      const cmp = String(a[sortField] ?? '').localeCompare(String(b[sortField] ?? ''));
      return cmp !== 0 ? cmp * dir : a.name.localeCompare(b.name);
    });
  }, [skills, search, category, subType, targetFilter, spFilter, favOnly, sortField, sortDir, isBookmarked]);

  const visible = filtered.slice(0, visibleCount);

  function toggleSort(field: SortField) {
    setVisibleCount(PAGE_SIZE);
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir(field === 'potency' || field === 'sp' ? 'desc' : 'asc');
    }
  }

  return (
    <>
      <div className="cat-tabs" role="tablist" aria-label="Skill categories">
        {CATEGORIES.map((c) => (
          <button
            key={c.key}
            type="button"
            role="tab"
            aria-selected={category === c.key}
            className={`cat-tab ${category === c.key ? 'active' : ''}`}
            onClick={() => {
              setCategory(c.key);
              setSubType('all');
              setVisibleCount(PAGE_SIZE);
            }}
          >
            <img src={c.icon} alt="" width={18} height={18} aria-hidden="true" />
            <span>{c.label}</span>
            <span className="cat-count">{catCounts[c.key] ?? 0}</span>
          </button>
        ))}

        <button
          type="button"
          className={`cat-tab ${favOnly ? 'active' : ''}`}
          aria-pressed={favOnly}
          onClick={() => {
            setFavOnly((v) => !v);
            setVisibleCount(PAGE_SIZE);
          }}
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

      <section className="filter-card" aria-label="Filter Octopath skills">
        <div className="filter-grid filter-grid-equal-4">
          <SearchInput
            value={search}
            onChange={(v) => {
              setSearch(v);
              setVisibleCount(PAGE_SIZE);
            }}
            placeholder="Search skill name, ailment, element, or effect..."
            ariaLabel="Search Octopath skills"
          />

          <select
            className="search-input"
            style={{ paddingLeft: '0.85rem' }}
            value={targetFilter}
            onChange={(e) => {
              setTargetFilter(e.target.value);
              setVisibleCount(PAGE_SIZE);
            }}
            aria-label="Filter by target"
          >
            {TARGETS.map((t) => (
              <option key={t} value={t}>
                {t === 'all' ? 'All Targets' : t}
              </option>
            ))}
          </select>

          <select
            className="search-input"
            style={{ paddingLeft: '0.85rem' }}
            value={spFilter}
            onChange={(e) => {
              setSpFilter(e.target.value);
              setVisibleCount(PAGE_SIZE);
            }}
            aria-label="Filter by SP cost tier"
          >
            {SP_TIERS.map((sp) => (
              <option key={sp.value} value={sp.value}>
                {sp.label}
              </option>
            ))}
          </select>

          <select
            className="search-input"
            style={{ paddingLeft: '0.85rem' }}
            value={`${sortField}:${sortDir}`}
            onChange={(e) => {
              const [f, d] = e.target.value.split(':');
              setSortField(f as SortField);
              setSortDir(d as 'asc' | 'desc');
              setVisibleCount(PAGE_SIZE);
            }}
            aria-label="Sort skills"
          >
            <option value="name:asc">Sort: Name (A → Z)</option>
            <option value="name:desc">Sort: Name (Z → A)</option>
            <option value="sp:asc">Sort: SP (Low → High)</option>
            <option value="sp:desc">Sort: SP (High → Low)</option>
            <option value="potency:desc">Sort: Max Boost Potency</option>
          </select>
        </div>

        {subTypes.length > 0 && (
          <div className="filter-pills" style={{ marginTop: '0.85rem' }} role="group" aria-label="Filter by subtype">
            <button
              type="button"
              className={`filter-pill ${subType === 'all' ? 'active' : ''}`}
              aria-pressed={subType === 'all'}
              onClick={() => {
                setSubType('all');
                setVisibleCount(PAGE_SIZE);
              }}
            >
              All Subtypes
            </button>
            {subTypes.map((st) => (
              <button
                key={st}
                type="button"
                className={`filter-pill ${subType === st ? 'active' : ''}`}
                aria-pressed={subType === st}
                onClick={() => {
                  setSubType(st);
                  setVisibleCount(PAGE_SIZE);
                }}
              >
                {st}
              </button>
            ))}
          </div>
        )}

        <div style={{ marginTop: '0.85rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.65rem', fontSize: '0.86rem', color: 'var(--text-muted)' }}>
          <span>
            Showing <strong style={{ color: 'var(--text-primary)' }}>{visible.length}</strong> of {filtered.length} matching skills ({skills.length} total)
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
            {(search || category !== 'All' || subType !== 'all' || targetFilter !== 'all' || spFilter !== 'all' || favOnly) && (
              <button
                type="button"
                className="btn-ghost"
                onClick={() => {
                  setSearch('');
                  setCategory('All');
                  setSubType('all');
                  setTargetFilter('all');
                  setSpFilter('all');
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
          <p style={{ color: 'var(--text-secondary)', marginBottom: '0.75rem' }}>
            No skills match your active filters.
          </p>
          <button
            type="button"
            className="btn-primary"
            style={{ alignSelf: 'center' }}
            onClick={() => {
              setSearch('');
              setCategory('All');
              setSubType('all');
              setTargetFilter('all');
              setSpFilter('all');
              setFavOnly(false);
              setVisibleCount(PAGE_SIZE);
            }}
          >
            Reset filters
          </button>
        </div>
      ) : viewMode === 'table' ? (
        <div className="table-wrap">
          <table className="codex-table" aria-label="Octopath skills table">
            <thead>
              <tr>
                {([
                  ['name', 'Skill'],
                  ['category', 'Category'],
                  ['sp', 'SP'],
                  ['target', 'Target'],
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
                <th>Turns</th>
                <th>
                  <button
                    type="button"
                    className={`th-sort-btn ${sortField === 'potency' ? 'active' : ''}`}
                    onClick={() => toggleSort('potency')}
                  >
                    Boost Ratios <SortIcon dir={sortField === 'potency' ? sortDir : null} />
                  </button>
                </th>
                <th>Effect</th>
                <th>★</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((s) => (
                <tr
                  key={s.id}
                  className="table-row-clickable"
                  tabIndex={0}
                  onClick={() => setSelectedSkill(s)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedSkill(s);
                    }
                  }}
                >
                  <td style={{ fontWeight: 600, whiteSpace: 'nowrap', color: 'var(--crystal)' }}>
                    {s.name}
                    {s.subType && (
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', fontWeight: 400 }}>
                        {s.subType}
                      </div>
                    )}
                  </td>
                  <td>
                    <span className={`role-badge ${catClass(s.category)}`}>{s.category}</span>
                  </td>
                  <td style={{ fontFamily: 'var(--font-tech)', fontWeight: 700, whiteSpace: 'nowrap' }}>
                    {s.sp !== null && s.sp !== undefined && Number(s.sp) > 0 ? `${String(s.sp)}` : '0'}
                  </td>
                  <td style={{ whiteSpace: 'nowrap', color: 'var(--text-secondary)' }}>{s.target || '—'}</td>
                  <td style={{ whiteSpace: 'nowrap', color: 'var(--text-muted)' }}>{s.turns || '—'}</td>
                  <td style={{ whiteSpace: 'nowrap', fontSize: '0.82rem', color: 'var(--gold)' }}>
                    {s.ratios && s.ratios.some((r) => r > 0) ? s.ratios.join(' / ') : '—'}
                  </td>
                  <td style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                    {s.detail || '—'}
                    {s.ailments && s.ailments.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem', marginTop: '0.25rem' }}>
                        {s.ailments.map((a, idx) => (
                          <span key={`${a.name}-${idx}`} className="role-badge" style={{ textTransform: 'none', fontSize: '0.7rem' }}>
                            {a.name}{a.efficacy ? ` (${a.efficacy}%)` : ''}
                          </span>
                        ))}
                      </div>
                    )}
                  </td>
                  <td>
                    <BookmarkButton entityId={`octopath:skill:${s.id}`} compact />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <section className="card-grid" aria-label="Octopath skills grid">
          {visible.map((s) => (
            <article
              key={s.id}
              className="codex-card codex-card-interactive"
              tabIndex={0}
              style={{ cursor: 'pointer' }}
              onClick={() => setSelectedSkill(s)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSelectedSkill(s);
                }
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                <div>
                  <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.12rem' }}>{s.name}</h2>
                  <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    {s.subType || s.category} · Target: <strong style={{ color: 'var(--text-primary)' }}>{s.target || '—'}</strong>
                  </p>
                </div>
                <span className={`role-badge ${catClass(s.category)}`}>{s.category}</span>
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

              <div style={{ marginTop: 'auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.78rem', color: 'var(--crystal)' }}>Inspect Details →</span>
                <BookmarkButton entityId={`octopath:skill:${s.id}`} />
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
            Load More Skills ({filtered.length - visible.length} remaining)
          </button>
        </div>
      )}

      <DetailModal
        isOpen={Boolean(selectedSkill)}
        onClose={() => setSelectedSkill(null)}
        title={selectedSkill?.name ?? ''}
        subtitle={
          selectedSkill
            ? `${selectedSkill.subType || selectedSkill.category} · Target: ${selectedSkill.target || '—'}`
            : undefined
        }
        badges={
          selectedSkill && (
            <>
              <span className={`role-badge ${catClass(selectedSkill.category)}`}>{selectedSkill.category}</span>
              <span className="stat-chip" style={{ padding: '0.18rem 0.6rem' }}>
                SP: <strong>{selectedSkill.sp ?? 0}</strong>
              </span>
              {selectedSkill.turns && (
                <span className="stat-chip" style={{ padding: '0.18rem 0.6rem' }}>
                  Turns: <strong>{selectedSkill.turns}</strong>
                </span>
              )}
            </>
          )
        }
        headerAction={
          selectedSkill && <BookmarkButton entityId={`octopath:skill:${selectedSkill.id}`} />
        }
      >
        {selectedSkill && (
          <>
            <p style={{ fontSize: '0.96rem', color: 'var(--text-primary)' }}>
              {selectedSkill.detail || 'No description available.'}
            </p>

            {((selectedSkill.ratios && selectedSkill.ratios.some((r) => r > 0)) ||
              (selectedSkill.hits && selectedSkill.hits.some((h) => h > 0))) && (
              <div className="table-wrap">
                <table className="codex-table">
                  <thead>
                    <tr>
                      <th>Boost Level</th>
                      <th>0 BP (Base)</th>
                      <th>1 BP</th>
                      <th>2 BP</th>
                      <th>3 BP (Max)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedSkill.ratios && selectedSkill.ratios.some((r) => r > 0) && (
                      <tr>
                        <td style={{ fontWeight: 600 }}>Potency Ratio</td>
                        {[0, 1, 2, 3].map((i) => (
                          <td key={i} style={{ color: 'var(--gold)', fontWeight: 700 }}>
                            {selectedSkill.ratios?.[i] ?? '—'}
                          </td>
                        ))}
                      </tr>
                    )}
                    {selectedSkill.hits && selectedSkill.hits.some((h) => h > 0) && (
                      <tr>
                        <td style={{ fontWeight: 600 }}>Hit Count</td>
                        {[0, 1, 2, 3].map((i) => (
                          <td key={i}>{selectedSkill.hits?.[i] ?? '—'}</td>
                        ))}
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {selectedSkill.ailments && selectedSkill.ailments.length > 0 && (
              <div>
                <h3 style={{ fontFamily: 'var(--font-tech)', fontSize: '0.84rem', textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)', marginBottom: '0.45rem' }}>
                  Ailments / Buffs
                </h3>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                  {selectedSkill.ailments.map((a, idx) => (
                    <span key={`${a.name}-${idx}`} className="role-badge" style={{ textTransform: 'none' }}>
                      {a.name}{a.value ? ` (${a.value})` : ''}{a.efficacy ? ` · ${a.efficacy}%` : ''}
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
