'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { BookmarkButton } from '@/components/BookmarkButton';
import { useBookmarks } from '@/components/BookmarksProvider';
import { DetailModal } from '@/components/DetailModal';
import { SortIcon, StarIcon } from '@/components/Icons';
import { SearchInput } from '@/components/SearchInput';
import { useViewMode, ViewModeToggle } from '@/components/ViewModeToggle';
import type { OctopathCrossLinks, OctopathEquipmentRecord } from '@/lib/octopath-data';

const EQUIP_TABS = [
  { key: 'All', label: 'All Equipment', icon: '/assets/octopath/ui/cat-all.svg' },
  { key: 'Weapon', label: 'Weapons', icon: '/assets/octopath/ui/cat-physical.svg' },
  { key: 'Armor', label: 'Armor', icon: '/assets/octopath/ui/nav-equipment.svg' },
  { key: 'Accessories', label: 'Accessories', icon: '/assets/octopath/icons/icon_accessories.png' },
] as const;

const STAT_COLS: { key: string; label: string; short: string; icon: string }[] = [
  { key: 'hp', label: 'HP', short: 'HP', icon: '/assets/octopath/icons/icon_hp.png' },
  { key: 'sp', label: 'SP', short: 'SP', icon: '/assets/octopath/icons/icon_sp.png' },
  { key: 'patk', label: 'Phys. Atk.', short: 'PATK', icon: '/assets/octopath/icons/icon_patk.png' },
  { key: 'matk', label: 'Elem. Atk.', short: 'MATK', icon: '/assets/octopath/icons/icon_matk.png' },
  { key: 'pdef', label: 'Phys. Def.', short: 'PDEF', icon: '/assets/octopath/icons/icon_pdef.png' },
  { key: 'mdef', label: 'Elem. Def.', short: 'MDEF', icon: '/assets/octopath/icons/icon_mdef.png' },
  { key: 'spd', label: 'Speed', short: 'SPD', icon: '/assets/octopath/icons/icon_spd.png' },
  { key: 'crt', label: 'Critical', short: 'CRT', icon: '/assets/octopath/icons/icon_crt.png' },
  { key: 'acc', label: 'Accuracy', short: 'ACC', icon: '/assets/octopath/icons/icon_acc.png' },
  { key: 'eva', label: 'Evasion', short: 'EVA', icon: '/assets/octopath/icons/icon_eva.png' },
];

const MIN_THRESHOLDS = [0, 20, 40, 60, 80, 100, 150, 200, 300] as const;
const PAGE_SIZE = 60;

type SortKey = 'name' | 'type' | 'cost' | string;

export function OctopathEquipmentExplorer({
  items,
  crossLinks,
  initialQuery = '',
}: {
  items: OctopathEquipmentRecord[];
  crossLinks: OctopathCrossLinks;
  initialQuery?: string;
}) {
  const [viewMode, setViewMode] = useViewMode('octopath_view_equipment', 'table');
  const { isBookmarked, countByPrefix } = useBookmarks();

  const [search, setSearch] = useState(initialQuery);
  const [tab, setTab] = useState<string>('All');
  const [subType, setSubType] = useState<string>('all');
  const [statFilter, setStatFilter] = useState<string>('all');
  const [minStat, setMinStat] = useState<number>(0);
  const [favOnly, setFavOnly] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>('name');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [selectedItem, setSelectedItem] = useState<OctopathEquipmentRecord | null>(null);

  const favCount = countByPrefix('octopath:equipment:');

  const tabCounts = useMemo(() => {
    const counts: Record<string, number> = {
      All: items.length,
      Weapon: 0,
      Armor: 0,
      Accessories: 0,
    };
    for (const item of items) {
      if (item.kind === 'Weapon') counts.Weapon += 1;
      else if (item.type === 'Accessories') counts.Accessories += 1;
      else counts.Armor += 1;
    }
    return counts;
  }, [items]);

  const subtypes = useMemo(() => {
    const pool = items.filter((item) => {
      if (tab === 'Weapon') return item.kind === 'Weapon';
      if (tab === 'Armor') return item.kind === 'Armor' && item.type !== 'Accessories';
      if (tab === 'Accessories') return item.type === 'Accessories';
      return true;
    });
    return Array.from(new Set(pool.map((i) => i.type).filter(Boolean))).sort();
  }, [items, tab]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = items.filter((item) => {
      if (favOnly && !isBookmarked(`octopath:equipment:${item.id}`)) return false;
      if (tab === 'Weapon' && item.kind !== 'Weapon') return false;
      if (tab === 'Armor' && (item.kind !== 'Armor' || item.type === 'Accessories')) return false;
      if (tab === 'Accessories' && item.type !== 'Accessories') return false;
      if (subType !== 'all' && item.type !== subType) return false;

      if (statFilter !== 'all') {
        const val = Number(item.stats?.[statFilter] ?? 0);
        if (val <= 0 || val < minStat) return false;
      } else if (minStat > 0) {
        const maxAny = Math.max(0, ...STAT_COLS.map((c) => Number(item.stats?.[c.key] ?? 0)));
        if (maxAny < minStat) return false;
      }

      if (!q) return true;
      const key = item.name.trim().toLowerCase();
      const shopList = (crossLinks.shopsByItem[key] ?? []).join(' ');
      const npcList = (crossLinks.npcsByItem[key] ?? []).map((n) => `${n.name} ${n.area}`).join(' ');
      return `${item.name} ${item.kind} ${item.type} ${item.effect ?? ''} ${item.source ?? ''} ${shopList} ${npcList}`
        .toLowerCase()
        .includes(q);
    });

    const dir = sortDir === 'asc' ? 1 : -1;
    return [...list].sort((a, b) => {
      if (sortKey === 'name' || sortKey === 'type') {
        const cmp = String(a[sortKey] ?? '').localeCompare(String(b[sortKey] ?? ''));
        return cmp !== 0 ? cmp * dir : a.name.localeCompare(b.name);
      }
      if (sortKey === 'cost') {
        const cmp = (Number(a.costValue) || 0) - (Number(b.costValue) || 0);
        return cmp !== 0 ? cmp * dir : a.name.localeCompare(b.name);
      }
      const va = Number(a.stats?.[sortKey] ?? 0);
      const vb = Number(b.stats?.[sortKey] ?? 0);
      return va !== vb ? (va - vb) * dir : a.name.localeCompare(b.name);
    });
  }, [items, crossLinks, search, tab, subType, statFilter, minStat, favOnly, sortKey, sortDir, isBookmarked]);

  const visible = filtered.slice(0, visibleCount);

  function toggleSort(key: SortKey) {
    setVisibleCount(PAGE_SIZE);
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'name' || key === 'type' ? 'asc' : 'desc');
    }
  }

  return (
    <>
      <div className="cat-tabs" role="tablist" aria-label="Equipment categories">
        {EQUIP_TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            className={`cat-tab ${tab === t.key ? 'active' : ''}`}
            onClick={() => {
              setTab(t.key);
              setSubType('all');
              setVisibleCount(PAGE_SIZE);
            }}
          >
            <img src={t.icon} alt="" width={18} height={18} aria-hidden="true" />
            <span>{t.label}</span>
            <span className="cat-count">{tabCounts[t.key] ?? 0}</span>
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

      <section className="filter-card" aria-label="Filter Octopath equipment">
        <div className="filter-grid filter-grid-equal-4">
          <SearchInput
            value={search}
            onChange={(v) => {
              setSearch(v);
              setVisibleCount(PAGE_SIZE);
            }}
            placeholder="Search gear, effect, shop town, or NPC..."
            ariaLabel="Search Octopath equipment"
          />

          <select
            className="search-input"
            style={{ paddingLeft: '0.85rem' }}
            value={statFilter}
            onChange={(e) => {
              setStatFilter(e.target.value);
              setVisibleCount(PAGE_SIZE);
            }}
            aria-label="Filter by stat attribute"
          >
            <option value="all">Any Stat</option>
            {STAT_COLS.map((c) => (
              <option key={c.key} value={c.key}>
                {c.label} ({c.short})
              </option>
            ))}
          </select>

          <select
            className="search-input"
            style={{ paddingLeft: '0.85rem' }}
            value={String(minStat)}
            onChange={(e) => {
              setMinStat(Number(e.target.value) || 0);
              setVisibleCount(PAGE_SIZE);
            }}
            aria-label="Minimum stat value"
          >
            {MIN_THRESHOLDS.map((th) => (
              <option key={th} value={String(th)}>
                {th === 0 ? 'Any Value' : `Min ${th}+`}
              </option>
            ))}
          </select>

          <select
            className="search-input"
            style={{ paddingLeft: '0.85rem' }}
            value={`${sortKey}:${sortDir}`}
            onChange={(e) => {
              const [k, d] = e.target.value.split(':');
              setSortKey(k);
              setSortDir(d as 'asc' | 'desc');
              setVisibleCount(PAGE_SIZE);
            }}
            aria-label="Sort equipment"
          >
            <option value="name:asc">Sort: Name (A → Z)</option>
            <option value="patk:desc">Sort: Highest P.Atk</option>
            <option value="matk:desc">Sort: Highest M.Atk</option>
            <option value="pdef:desc">Sort: Highest P.Def</option>
            <option value="mdef:desc">Sort: Highest M.Def</option>
            <option value="spd:desc">Sort: Highest Speed</option>
            <option value="crt:desc">Sort: Highest Critical</option>
            <option value="hp:desc">Sort: Highest HP</option>
            <option value="cost:desc">Sort: Highest Price</option>
          </select>
        </div>

        <div className="filter-pills" style={{ marginTop: '0.85rem' }} role="group" aria-label="Filter by weapon or armor subtype">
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
          {subtypes.map((st) => (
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

        <div style={{ marginTop: '0.85rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.65rem', fontSize: '0.86rem', color: 'var(--text-muted)' }}>
          <span>
            Showing <strong style={{ color: 'var(--text-primary)' }}>{visible.length}</strong> of {filtered.length} matching items ({items.length} total)
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
            {(search || tab !== 'All' || subType !== 'all' || statFilter !== 'all' || minStat > 0 || favOnly) && (
              <button
                type="button"
                className="btn-ghost"
                onClick={() => {
                  setSearch('');
                  setTab('All');
                  setSubType('all');
                  setStatFilter('all');
                  setMinStat(0);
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
            No equipment matches your active filters.
          </p>
          <button
            type="button"
            className="btn-primary"
            style={{ alignSelf: 'center' }}
            onClick={() => {
              setSearch('');
              setTab('All');
              setSubType('all');
              setStatFilter('all');
              setMinStat(0);
              setFavOnly(false);
              setVisibleCount(PAGE_SIZE);
            }}
          >
            Reset filters
          </button>
        </div>
      ) : viewMode === 'table' ? (
        <div className="table-wrap">
          <table className="codex-table" aria-label="Octopath equipment 10-stat comparison table">
            <thead>
              <tr>
                <th>
                  <button type="button" className={`th-sort-btn ${sortKey === 'name' ? 'active' : ''}`} onClick={() => toggleSort('name')}>
                    Item <SortIcon dir={sortKey === 'name' ? sortDir : null} />
                  </button>
                </th>
                <th>
                  <button type="button" className={`th-sort-btn ${sortKey === 'type' ? 'active' : ''}`} onClick={() => toggleSort('type')}>
                    Type <SortIcon dir={sortKey === 'type' ? sortDir : null} />
                  </button>
                </th>
                {STAT_COLS.map((c) => (
                  <th key={c.key} title={c.label}>
                    <button
                      type="button"
                      className={`th-sort-btn ${sortKey === c.key ? 'active' : ''}`}
                      onClick={() => toggleSort(c.key)}
                    >
                      <img src={c.icon} alt="" width={14} height={14} aria-hidden="true" />
                      <span>{c.short}</span>
                      <SortIcon dir={sortKey === c.key ? sortDir : null} />
                    </button>
                  </th>
                ))}
                <th>
                  <button type="button" className={`th-sort-btn ${sortKey === 'cost' ? 'active' : ''}`} onClick={() => toggleSort('cost')}>
                    Price <SortIcon dir={sortKey === 'cost' ? sortDir : null} />
                  </button>
                </th>
                <th>Source &amp; Cross-Links</th>
                <th>★</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((item) => {
                const itemKey = item.name.trim().toLowerCase();
                const shopLocations = crossLinks.shopsByItem[itemKey] ?? [];
                const npcHolders = crossLinks.npcsByItem[itemKey] ?? [];

                return (
                  <tr
                    key={item.id}
                    className="table-row-clickable"
                    tabIndex={0}
                    onClick={() => setSelectedItem(item)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedItem(item);
                      }
                    }}
                  >
                    <td style={{ fontWeight: 600, whiteSpace: 'nowrap', color: 'var(--crystal)' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                        {item.iconPath && <img src={item.iconPath} alt="" width={20} height={20} />}
                        <span>{item.name}</span>
                      </span>
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <span className="role-badge">{item.type}</span>
                    </td>
                    {STAT_COLS.map((c) => {
                      const v = item.stats?.[c.key] ?? 0;
                      return (
                        <td
                          key={c.key}
                          style={{
                            fontFamily: 'var(--font-tech)',
                            fontWeight: v !== 0 ? 700 : 400,
                            color: v > 0 ? 'var(--text-primary)' : v < 0 ? 'var(--red)' : 'var(--text-muted)',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {v !== 0 ? v : '·'}
                        </td>
                      );
                    })}
                    <td style={{ whiteSpace: 'nowrap', color: 'var(--gold)' }}>
                      {item.costValue ? `${item.costValue.toLocaleString()} L` : '—'}
                    </td>
                    <td style={{ fontSize: '0.8rem', minWidth: '190px' }} onClick={(e) => e.stopPropagation()}>
                      {item.source && <div style={{ color: 'var(--text-secondary)' }}>{item.source}</div>}
                      {(shopLocations.length > 0 || npcHolders.length > 0) && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem', marginTop: '0.25rem' }}>
                          {shopLocations.slice(0, 2).map((loc) => (
                            <Link
                              key={`tshop-${item.id}-${loc}`}
                              href={`/octopath/shops?q=${encodeURIComponent(item.name)}`}
                              className="filter-pill"
                              style={{ fontSize: '0.7rem', padding: '0.12rem 0.42rem' }}
                            >
                              Shop: {loc}
                            </Link>
                          ))}
                          {npcHolders.slice(0, 1).map((npc) => (
                            <Link
                              key={`tnpc-${item.id}-${npc.name}`}
                              href={`/octopath/npcs?q=${encodeURIComponent(item.name)}`}
                              className="filter-pill"
                              style={{ fontSize: '0.7rem', padding: '0.12rem 0.42rem', borderColor: 'var(--border-gold)', color: 'var(--gold)' }}
                            >
                              NPC: {npc.name}
                            </Link>
                          ))}
                        </div>
                      )}
                    </td>
                    <td>
                      <BookmarkButton entityId={`octopath:equipment:${item.id}`} compact />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <section className="card-grid" aria-label="Octopath equipment grid">
          {visible.map((item) => {
            const nonZeroStats = STAT_COLS.filter((c) => (item.stats?.[c.key] ?? 0) !== 0);
            const itemKey = item.name.trim().toLowerCase();
            const shopLocations = crossLinks.shopsByItem[itemKey] ?? [];
            const npcHolders = crossLinks.npcsByItem[itemKey] ?? [];

            return (
              <article
                key={item.id}
                className="codex-card codex-card-interactive"
                tabIndex={0}
                style={{ cursor: 'pointer' }}
                onClick={() => setSelectedItem(item)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedItem(item);
                  }
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.6rem' }}>
                  <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', minWidth: 0 }}>
                    {item.iconPath && (
                      <img src={item.iconPath} alt="" width={28} height={28} style={{ flexShrink: 0, objectFit: 'contain' }} />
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
                    {nonZeroStats.map((c) => (
                      <span key={c.key} className="stat-chip" style={{ padding: '0.18rem 0.5rem' }}>
                        {c.short}: <strong>{item.stats![c.key]! > 0 ? `+${item.stats![c.key]}` : item.stats![c.key]}</strong>
                      </span>
                    ))}
                  </div>
                )}

                {item.effect && <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>{item.effect}</p>}

                {(shopLocations.length > 0 || npcHolders.length > 0) && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.32rem' }} onClick={(e) => e.stopPropagation()}>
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

                <div style={{ marginTop: 'auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.78rem', color: 'var(--crystal)' }}>Inspect Gear →</span>
                  <BookmarkButton entityId={`octopath:equipment:${item.id}`} />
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
            Load More Gear ({filtered.length - visible.length} remaining)
          </button>
        </div>
      )}

      <DetailModal
        isOpen={Boolean(selectedItem)}
        onClose={() => setSelectedItem(null)}
        title={selectedItem?.name ?? ''}
        subtitle={selectedItem ? `${selectedItem.kind} · ${selectedItem.type}` : undefined}
        badges={
          selectedItem && (
            <>
              <span className="role-badge">{selectedItem.type}</span>
              {selectedItem.costValue ? (
                <span className="role-badge" style={{ borderColor: 'var(--border-gold)', color: 'var(--gold)', background: 'var(--gold-soft)' }}>
                  {selectedItem.costValue.toLocaleString()} Leaves
                </span>
              ) : null}
            </>
          )
        }
        headerAction={
          selectedItem && <BookmarkButton entityId={`octopath:equipment:${selectedItem.id}`} />
        }
      >
        {selectedItem && (
          <>
            {selectedItem.effect && (
              <p style={{ fontSize: '0.94rem', color: 'var(--text-primary)' }}>{selectedItem.effect}</p>
            )}

            <div className="aptitude-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))' }}>
              {STAT_COLS.map((c) => {
                const v = selectedItem.stats?.[c.key] ?? 0;
                return (
                  <div key={c.key} className="aptitude-cell">
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                      <img src={c.icon} alt="" width={14} height={14} aria-hidden="true" />
                      {c.short}
                    </span>
                    <strong style={{ color: v > 0 ? 'var(--crystal)' : v < 0 ? 'var(--red)' : 'var(--text-muted)' }}>
                      {v > 0 ? `+${v}` : v}
                    </strong>
                  </div>
                );
              })}
            </div>

            {selectedItem.source && (
              <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                <strong>Source:</strong> {selectedItem.source}
              </p>
            )}

            {(() => {
              const key = selectedItem.name.trim().toLowerCase();
              const shops = crossLinks.shopsByItem[key] ?? [];
              const npcs = crossLinks.npcsByItem[key] ?? [];
              if (shops.length === 0 && npcs.length === 0) return null;
              return (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                  {shops.map((loc) => (
                    <Link
                      key={`mshop-${loc}`}
                      href={`/octopath/shops?q=${encodeURIComponent(selectedItem.name)}`}
                      className="btn-primary"
                    >
                      Sold in {loc} →
                    </Link>
                  ))}
                  {npcs.map((n) => (
                    <Link
                      key={`mnpc-${n.name}`}
                      href={`/octopath/npcs?q=${encodeURIComponent(selectedItem.name)}`}
                      className="btn-ghost"
                    >
                      NPC: {n.name} ({n.area}) →
                    </Link>
                  ))}
                </div>
              );
            })()}
          </>
        )}
      </DetailModal>
    </>
  );
}
