'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { BookmarkButton } from '@/components/BookmarkButton';
import { useBookmarks } from '@/components/BookmarksProvider';
import { DetailModal } from '@/components/DetailModal';
import { SortIcon } from '@/components/Icons';
import { SearchInput } from '@/components/SearchInput';
import { useViewMode, ViewModeToggle } from '@/components/ViewModeToggle';
import type { OctopathCrossLinks, OctopathNpcRecord } from '@/lib/octopath-data';

const TYPES = ['all', 'Fame', 'Power', 'Wealth'] as const;
const PAGE_SIZE = 60;

type SortField = 'name' | 'type' | 'level' | 'area';

export function OctopathNpcsExplorer({
  npcs,
  crossLinks,
  initialQuery = '',
}: {
  npcs: OctopathNpcRecord[];
  crossLinks: OctopathCrossLinks;
  initialQuery?: string;
}) {
  const [viewMode, setViewMode] = useViewMode('octopath_view_npcs', 'table');
  const { isBookmarked, countByPrefix } = useBookmarks();

  const [search, setSearch] = useState(initialQuery);
  const [typeFilter, setTypeFilter] = useState<(typeof TYPES)[number]>('all');
  const [area, setArea] = useState('all');
  const [favOnly, setFavOnly] = useState(false);
  const [sortField, setSortField] = useState<SortField>('name');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [selectedNpc, setSelectedNpc] = useState<OctopathNpcRecord | null>(null);

  const favCount = countByPrefix('octopath:npc:');

  const areas = useMemo(() => {
    return Array.from(new Set(npcs.map((n) => n.area).filter((v): v is string => Boolean(v)))).sort();
  }, [npcs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = npcs.filter((n) => {
      if (favOnly && !isBookmarked(`octopath:npc:${n.id}`)) return false;
      if (typeFilter !== 'all' && n.type !== typeFilter) return false;
      if (area !== 'all' && n.area !== area) return false;
      if (!q) return true;
      return [
        n.name,
        n.type,
        n.area,
        n.subArea,
        n.inquire,
        n.invite,
        n.helperSkill,
        ...(n.items ?? []),
        n.obtain,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });

    const dir = sortDir === 'asc' ? 1 : -1;
    return [...list].sort((a, b) => {
      if (sortField === 'level') {
        const cmp = (Number(a.level) || 0) - (Number(b.level) || 0);
        return cmp !== 0 ? cmp * dir : a.name.localeCompare(b.name);
      }
      const cmp = String(a[sortField] ?? '').localeCompare(String(b[sortField] ?? ''));
      return cmp !== 0 ? cmp * dir : a.name.localeCompare(b.name);
    });
  }, [npcs, search, typeFilter, area, favOnly, sortField, sortDir, isBookmarked]);

  const visible = filtered.slice(0, visibleCount);

  function toggleSort(field: SortField) {
    setVisibleCount(PAGE_SIZE);
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir('asc');
    }
  }

  function renderCrossLinkedItem(rawName: string, keyPrefix: string) {
    const clean = rawName
      .replace(/\s*\(\d+%?\).*$/, '')
      .replace(/\s*x\d+$/i, '')
      .trim();
    const key = clean.toLowerCase();
    const inEquip = Boolean(crossLinks.equipByName[key]);
    const inShops = (crossLinks.shopsByItem[key]?.length ?? 0) > 0;
    const href = inEquip
      ? `/octopath/equipment?q=${encodeURIComponent(clean)}`
      : inShops
        ? `/octopath/shops?q=${encodeURIComponent(clean)}`
        : null;

    return href ? (
      <Link
        key={keyPrefix}
        href={href}
        className="filter-pill"
        style={{ fontSize: '0.72rem', padding: '0.16rem 0.48rem' }}
        onClick={(e) => e.stopPropagation()}
      >
        {rawName} →
      </Link>
    ) : (
      <span
        key={keyPrefix}
        className="stat-chip"
        style={{ fontSize: '0.72rem', padding: '0.16rem 0.48rem' }}
      >
        {rawName}
      </span>
    );
  }

  return (
    <>
      <section className="filter-card" aria-label="Filter Octopath townspeople">
        <div className="filter-grid filter-grid-3">
          <SearchInput
            value={search}
            onChange={(v) => {
              setSearch(v);
              setVisibleCount(PAGE_SIZE);
            }}
            placeholder="Search NPC, town, item, helper skill, or inquire perk..."
            ariaLabel="Search Octopath NPCs"
          />

          <select
            className="search-input"
            style={{ paddingLeft: '0.85rem' }}
            value={area}
            onChange={(e) => {
              setArea(e.target.value);
              setVisibleCount(PAGE_SIZE);
            }}
            aria-label="Filter NPCs by region"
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

        <div className="filter-pills" style={{ marginTop: '0.85rem' }} role="group" aria-label="Filter NPC by Path Influence">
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
              {t === 'all' ? 'All Paths' : t}
            </button>
          ))}
        </div>

        <div style={{ marginTop: '0.85rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.65rem', fontSize: '0.86rem', color: 'var(--text-muted)' }}>
          <span>
            Showing <strong style={{ color: 'var(--text-primary)' }}>{visible.length}</strong> of {filtered.length} matching NPCs ({npcs.length} total)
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
          <p style={{ color: 'var(--text-secondary)', marginBottom: '0.75rem' }}>No NPCs match your active filters.</p>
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
          <table className="codex-table" aria-label="Octopath townspeople table">
            <thead>
              <tr>
                {([
                  ['name', 'NPC'],
                  ['type', 'Path'],
                  ['level', 'Lv'],
                  ['area', 'Region'],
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
                <th>Path Actions &amp; Helper Skill</th>
                <th>Items</th>
                <th>★</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((npc) => {
                const itemList = (npc.items ?? []).filter(Boolean);
                return (
                  <tr
                    key={npc.id}
                    className="table-row-clickable"
                    tabIndex={0}
                    onClick={() => setSelectedNpc(npc)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedNpc(npc);
                      }
                    }}
                  >
                    <td style={{ fontWeight: 600, whiteSpace: 'nowrap', color: 'var(--crystal)' }}>{npc.name}</td>
                    <td><span className="role-badge">{npc.type}</span></td>
                    <td style={{ fontFamily: 'var(--font-tech)', fontWeight: 700, whiteSpace: 'nowrap' }}>
                      {npc.levelText || npc.level || '—'}
                    </td>
                    <td style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                      {npc.area}{npc.subArea ? ` · ${npc.subArea}` : ''}
                    </td>
                    <td style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      {npc.inquire && <div><strong style={{ color: 'var(--crystal)' }}>Inquire:</strong> {npc.inquire}</div>}
                      {npc.invite && <div><strong style={{ color: 'var(--gold)' }}>Invite:</strong> {npc.invite}{npc.inviteFacility ? ` (${npc.inviteFacility})` : ''}</div>}
                      {npc.helperSkill && <div><strong>Helper:</strong> {npc.helperSkill}</div>}
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem' }}>
                        {itemList.map((rawName, idx) =>
                          renderCrossLinkedItem(rawName, `t-${npc.id}-${idx}`)
                        )}
                      </div>
                    </td>
                    <td>
                      <BookmarkButton entityId={`octopath:npc:${npc.id}`} compact />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <section className="card-grid" aria-label="Octopath NPCs grid">
          {visible.map((npc) => {
            const itemList = (npc.items ?? []).filter(Boolean);
            return (
              <article
                key={npc.id}
                className="codex-card codex-card-interactive"
                tabIndex={0}
                style={{ cursor: 'pointer' }}
                onClick={() => setSelectedNpc(npc)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedNpc(npc);
                  }
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                  <div>
                    <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.12rem' }}>{npc.name}</h2>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      {npc.area}{npc.subArea ? ` · ${npc.subArea}` : ''} · Lv. {npc.levelText || npc.level || '—'}
                    </p>
                  </div>
                  <span className="role-badge">{npc.type}</span>
                </div>

                {(npc.inquire || npc.invite || npc.helperSkill) && (
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                    {npc.inquire && <div><strong style={{ color: 'var(--crystal)' }}>Inquire:</strong> {npc.inquire}</div>}
                    {npc.invite && (
                      <div>
                        <strong style={{ color: 'var(--gold)' }}>Invite:</strong> {npc.invite}
                        {npc.inviteFacility ? ` (${npc.inviteFacility})` : ''}
                      </div>
                    )}
                    {npc.helperSkill && (
                      <div>
                        <strong>Helper:</strong> {npc.helperSkill}
                        {npc.helperDesc ? ` — ${npc.helperDesc}` : ''}
                      </div>
                    )}
                  </div>
                )}

                {npc.weaknesses && npc.weaknesses.length > 0 && (
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    Shields: <strong style={{ color: 'var(--gold)' }}>{npc.shields ?? '—'}</strong> · Weak:{' '}
                    <strong style={{ color: 'var(--text-primary)' }}>{npc.weaknesses.join(', ')}</strong>
                  </div>
                )}

                {itemList.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.32rem' }}>
                    {itemList.map((rawName, idx) =>
                      renderCrossLinkedItem(rawName, `g-${npc.id}-${idx}`)
                    )}
                  </div>
                )}

                <div style={{ marginTop: 'auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.78rem', color: 'var(--crystal)' }}>Inspect NPC →</span>
                  <BookmarkButton entityId={`octopath:npc:${npc.id}`} />
                </div>
              </article>
            );
          })}
        </section>
      )}

      {visible.length < filtered.length && (
        <div style={{ marginTop: '1.5rem', textAlign: 'center' }}>
          <button
            type="button"
            className="btn-primary"
            onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
          >
            Load More NPCs ({filtered.length - visible.length} remaining)
          </button>
        </div>
      )}

      <DetailModal
        isOpen={Boolean(selectedNpc)}
        onClose={() => setSelectedNpc(null)}
        title={selectedNpc?.name ?? ''}
        subtitle={
          selectedNpc
            ? `${selectedNpc.area ?? 'Orsterra'}${selectedNpc.subArea ? ` · ${selectedNpc.subArea}` : ''} · Lv. ${selectedNpc.levelText || selectedNpc.level || '—'}`
            : undefined
        }
        badges={
          selectedNpc && (
            <>
              <span className="role-badge">{selectedNpc.type}</span>
              {selectedNpc.shields !== null && selectedNpc.shields !== undefined && (
                <span className="stat-chip" style={{ padding: '0.18rem 0.6rem' }}>
                  Shields: <strong style={{ color: 'var(--gold)' }}>{selectedNpc.shields}</strong>
                </span>
              )}
              {selectedNpc.hp && (
                <span className="stat-chip" style={{ padding: '0.18rem 0.6rem' }}>
                  HP: <strong>{selectedNpc.hp.toLocaleString()}</strong>
                </span>
              )}
            </>
          )
        }
        headerAction={
          selectedNpc && <BookmarkButton entityId={`octopath:npc:${selectedNpc.id}`} />
        }
      >
        {selectedNpc && (
          <>
            <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
              {selectedNpc.inquire && <div><strong style={{ color: 'var(--crystal)' }}>Inquire:</strong> {selectedNpc.inquire}</div>}
              {selectedNpc.invite && (
                <div>
                  <strong style={{ color: 'var(--gold)' }}>Invite:</strong> {selectedNpc.invite}
                  {selectedNpc.inviteDesc ? ` — ${selectedNpc.inviteDesc}` : ''}
                </div>
              )}
              {selectedNpc.helperSkill && (
                <div>
                  <strong>Helper Skill ({selectedNpc.helperType || 'Support'}):</strong> {selectedNpc.helperSkill}
                  {selectedNpc.helperDesc ? ` — ${selectedNpc.helperDesc}` : ''}
                  {selectedNpc.uses ? ` (${selectedNpc.uses} uses)` : ''}
                </div>
              )}
              {selectedNpc.obtain && <div><strong>Battle Obtain:</strong> {selectedNpc.obtain}</div>}
              {selectedNpc.drop && <div><strong>Drop:</strong> {selectedNpc.drop}</div>}
              {selectedNpc.note && <div><strong>Note:</strong> {selectedNpc.note}</div>}
            </div>

            {selectedNpc.weaknesses && selectedNpc.weaknesses.length > 0 && (
              <div>
                <h3 style={{ fontFamily: 'var(--font-tech)', fontSize: '0.84rem', textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)', marginBottom: '0.4rem' }}>
                  Contend Weaknesses
                </h3>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                  {selectedNpc.weaknesses.map((w) => (
                    <span key={w} className="role-badge">{w}</span>
                  ))}
                </div>
              </div>
            )}

            {selectedNpc.items && selectedNpc.items.some(Boolean) && (
              <div>
                <h3 style={{ fontFamily: 'var(--font-tech)', fontSize: '0.84rem', textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)', marginBottom: '0.4rem' }}>
                  Items (Click to Cross-Link)
                </h3>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                  {selectedNpc.items
                    .filter(Boolean)
                    .map((rawName, idx) => renderCrossLinkedItem(rawName, `m-${selectedNpc.id}-${idx}`))}
                </div>
              </div>
            )}
          </>
        )}
      </DetailModal>
    </>
  );
}
