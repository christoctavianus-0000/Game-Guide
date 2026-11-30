'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { BookmarkButton } from '@/components/BookmarkButton';
import { SearchInput } from '@/components/SearchInput';
import type { OctopathCrossLinks, OctopathEquipmentRecord } from '@/lib/octopath-data';

const KINDS = ['all', 'Weapon', 'Armor'] as const;
const SORTS = [
  { value: 'name', label: 'Sort: Name' },
  { value: 'patk', label: 'Sort: Highest P.Atk' },
  { value: 'matk', label: 'Sort: Highest M.Atk' },
  { value: 'pdef', label: 'Sort: Highest P.Def' },
  { value: 'mdef', label: 'Sort: Highest M.Def' },
  { value: 'spd', label: 'Sort: Highest Speed' },
  { value: 'cost', label: 'Sort: Highest Price' },
] as const;

const STAT_KEYS: [string, string][] = [
  ['patk', 'P.Atk'],
  ['matk', 'M.Atk'],
  ['pdef', 'P.Def'],
  ['mdef', 'M.Def'],
  ['spd', 'Spd'],
  ['crt', 'Crt'],
  ['acc', 'Acc'],
  ['eva', 'Eva'],
  ['hp', 'HP'],
  ['sp', 'SP'],
];

const PAGE_SIZE = 60;

export function OctopathEquipmentExplorer({
  items,
  crossLinks,
  initialQuery = '',
}: {
  items: OctopathEquipmentRecord[];
  crossLinks: OctopathCrossLinks;
  initialQuery?: string;
}) {
  const [search, setSearch] = useState(initialQuery);
  const [kind, setKind] = useState<(typeof KINDS)[number]>('all');
  const [itemType, setItemType] = useState('all');
  const [sortBy, setSortBy] = useState<(typeof SORTS)[number]['value']>('name');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const types = useMemo(() => {
    return Array.from(new Set(items.map((i) => i.type).filter(Boolean))).sort();
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = items.filter((item) => {
      if (kind !== 'all' && item.kind !== kind) return false;
      if (itemType !== 'all' && item.type !== itemType) return false;
      if (!q) return true;
      const key = item.name.trim().toLowerCase();
      const shopList = (crossLinks.shopsByItem[key] ?? []).join(' ');
      const npcList = (crossLinks.npcsByItem[key] ?? []).map((n) => `${n.name} ${n.area}`).join(' ');
      return `${item.name} ${item.kind} ${item.type} ${item.effect ?? ''} ${item.source ?? ''} ${shopList} ${npcList}`
        .toLowerCase()
        .includes(q);
    });

    const statVal = (it: OctopathEquipmentRecord, k: string) => Number(it.stats?.[k] ?? 0);
    return [...list].sort((a, b) => {
      switch (sortBy) {
        case 'patk':
        case 'matk':
        case 'pdef':
        case 'mdef':
        case 'spd':
          return statVal(b, sortBy) - statVal(a, sortBy) || a.name.localeCompare(b.name);
        case 'cost':
          return (Number(b.costValue) || 0) - (Number(a.costValue) || 0) || a.name.localeCompare(b.name);
        default:
          return a.name.localeCompare(b.name);
      }
    });
  }, [items, crossLinks, search, kind, itemType, sortBy]);

  const visible = filtered.slice(0, visibleCount);

  return (
    <>
      <section className="filter-card" aria-label="Filter Octopath equipment">
        <div
          className="filter-grid"
          style={{ gridTemplateColumns: 'minmax(200px, 1fr) minmax(140px, 175px) minmax(150px, 195px)' }}
        >
          <SearchInput
            value={search}
            onChange={(v) => {
              setSearch(v);
              setVisibleCount(PAGE_SIZE);
            }}
            placeholder="Search weapon, armor, effect, shop town, or NPC..."
            ariaLabel="Search Octopath equipment"
          />

          <select
            className="search-input"
            style={{ paddingLeft: '0.85rem' }}
            value={itemType}
            onChange={(e) => {
              setItemType(e.target.value);
              setVisibleCount(PAGE_SIZE);
            }}
            aria-label="Filter by equipment type"
          >
            <option value="all">All Types ({types.length})</option>
            {types.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            className="search-input"
            style={{ paddingLeft: '0.85rem' }}
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as (typeof SORTS)[number]['value'])}
            aria-label="Sort equipment"
          >
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-pills" style={{ marginTop: '0.85rem' }} role="group" aria-label="Filter by kind">
          {KINDS.map((k) => (
            <button
              key={k}
              type="button"
              className={`filter-pill ${kind === k ? 'active' : ''}`}
              onClick={() => {
                setKind(k);
                setVisibleCount(PAGE_SIZE);
              }}
            >
              {k === 'all' ? 'All Gear' : `${k}s`}
            </button>
          ))}
        </div>

        <div style={{ marginTop: '0.85rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.86rem', color: 'var(--text-muted)' }}>
          <span>
            Showing <strong style={{ color: 'var(--text-primary)' }}>{visible.length}</strong> of {filtered.length} matching items ({items.length} total)
          </span>
          {(search || kind !== 'all' || itemType !== 'all') && (
            <button
              type="button"
              className="btn-ghost"
              onClick={() => {
                setSearch('');
                setKind('all');
                setItemType('all');
                setVisibleCount(PAGE_SIZE);
              }}
            >
              Reset
            </button>
          )}
        </div>
      </section>

      <section className="card-grid" aria-label="Octopath equipment list">
        {visible.map((item) => {
          const nonZeroStats = STAT_KEYS.filter(([k]) => (item.stats?.[k] ?? 0) !== 0);
          const itemKey = item.name.trim().toLowerCase();
          const shopLocations = crossLinks.shopsByItem[itemKey] ?? [];
          const npcHolders = crossLinks.npcsByItem[itemKey] ?? [];

          return (
            <article key={item.id} className="codex-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.6rem' }}>
                <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', minWidth: 0 }}>
                  {item.iconPath && (
                    <img
                      src={item.iconPath}
                      alt=""
                      width={28}
                      height={28}
                      style={{ flexShrink: 0, objectFit: 'contain' }}
                    />
                  )}
                  <div style={{ minWidth: 0 }}>
                    <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem' }}>{item.name}</h2>
                    <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      {item.kind} · {item.type}
                    </p>
                  </div>
                </div>
                {item.costValue ? (
                  <span className="role-badge" style={{ borderColor: 'var(--border-gold)', color: 'var(--gold)', background: 'var(--gold-soft)' }}>
                    {item.costValue.toLocaleString()} L
                  </span>
                ) : null}
              </div>

              {nonZeroStats.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', fontSize: '0.76rem' }}>
                  {nonZeroStats.map(([k, label]) => (
                    <span key={k} className="stat-chip" style={{ padding: '0.18rem 0.5rem' }}>
                      {label}: <strong>{item.stats![k]! > 0 ? `+${item.stats![k]}` : item.stats![k]}</strong>
                    </span>
                  ))}
                </div>
              )}

              {item.effect && (
                <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>{item.effect}</p>
              )}

              {item.source && (
                <p style={{ fontSize: '0.79rem', color: 'var(--text-muted)' }}>
                  Source: <strong style={{ color: 'var(--text-primary)' }}>{item.source}</strong>
                </p>
              )}

              {(shopLocations.length > 0 || npcHolders.length > 0) && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.32rem' }}>
                  {shopLocations.slice(0, 3).map((loc) => (
                    <Link
                      key={`shop-${item.id}-${loc}`}
                      href={`/octopath/shops?q=${encodeURIComponent(item.name)}`}
                      className="filter-pill"
                      style={{ fontSize: '0.72rem', padding: '0.18rem 0.5rem' }}
                    >
                      Shop: {loc} →
                    </Link>
                  ))}
                  {npcHolders.slice(0, 2).map((npc) => (
                    <Link
                      key={`npc-${item.id}-${npc.name}`}
                      href={`/octopath/npcs?q=${encodeURIComponent(item.name)}`}
                      className="filter-pill"
                      style={{ fontSize: '0.72rem', padding: '0.18rem 0.5rem', borderColor: 'var(--border-gold)', color: 'var(--gold)' }}
                    >
                      NPC: {npc.name} ({npc.area}) →
                    </Link>
                  ))}
                </div>
              )}

              <div style={{ marginTop: 'auto' }}>
                <BookmarkButton entityId={`octopath:equipment:${item.id}`} />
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
            Load More Gear ({filtered.length - visible.length} remaining)
          </button>
        </div>
      )}
    </>
  );
}
