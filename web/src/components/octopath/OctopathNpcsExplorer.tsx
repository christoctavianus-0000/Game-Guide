'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { BookmarkButton } from '@/components/BookmarkButton';
import { SearchInput } from '@/components/SearchInput';
import type { OctopathCrossLinks, OctopathNpcRecord } from '@/lib/octopath-data';

const TYPES = ['all', 'Fame', 'Power', 'Wealth'] as const;
const PAGE_SIZE = 60;

export function OctopathNpcsExplorer({
  npcs,
  crossLinks,
  initialQuery = '',
}: {
  npcs: OctopathNpcRecord[];
  crossLinks: OctopathCrossLinks;
  initialQuery?: string;
}) {
  const [search, setSearch] = useState(initialQuery);
  const [typeFilter, setTypeFilter] = useState<(typeof TYPES)[number]>('all');
  const [area, setArea] = useState('all');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const areas = useMemo(() => {
    return Array.from(new Set(npcs.map((n) => n.area).filter((v): v is string => Boolean(v)))).sort();
  }, [npcs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return npcs.filter((n) => {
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
  }, [npcs, search, typeFilter, area]);

  const visible = filtered.slice(0, visibleCount);

  return (
    <>
      <section className="filter-card" aria-label="Filter Octopath townspeople">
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
        </div>

        <div className="filter-pills" style={{ marginTop: '0.85rem' }} role="group" aria-label="Filter NPC by Path Influence">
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
              {t === 'all' ? 'All Paths' : t}
            </button>
          ))}
        </div>

        <div style={{ marginTop: '0.85rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.86rem', color: 'var(--text-muted)' }}>
          <span>
            Showing <strong style={{ color: 'var(--text-primary)' }}>{visible.length}</strong> of {filtered.length} matching NPCs ({npcs.length} total)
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

      <section className="card-grid" aria-label="Octopath NPCs list">
        {visible.map((npc) => {
          const itemList = (npc.items ?? []).filter(Boolean);
          return (
            <article key={npc.id} className="codex-card">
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
                  {itemList.map((rawName, idx) => {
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
                        key={`${npc.id}-item-${idx}`}
                        href={href}
                        className="filter-pill"
                        style={{ fontSize: '0.74rem', padding: '0.18rem 0.5rem' }}
                      >
                        {rawName} →
                      </Link>
                    ) : (
                      <span
                        key={`${npc.id}-item-${idx}`}
                        className="stat-chip"
                        style={{ fontSize: '0.74rem', padding: '0.18rem 0.5rem' }}
                      >
                        {rawName}
                      </span>
                    );
                  })}
                </div>
              )}

              <div style={{ marginTop: 'auto' }}>
                <BookmarkButton entityId={`octopath:npc:${npc.id}`} />
              </div>
            </article>
          );
        })}
      </section>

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
    </>
  );
}
