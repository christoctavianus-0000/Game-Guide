'use client';

import { useMemo, useState } from 'react';
import { BookmarkButton } from '@/components/BookmarkButton';
import { useBookmarks } from '@/components/BookmarksProvider';
import { DetailModal } from '@/components/DetailModal';
import { SortIcon } from '@/components/Icons';
import { SearchInput } from '@/components/SearchInput';
import { useViewMode, ViewModeToggle } from '@/components/ViewModeToggle';
import type { Bd2EquipmentRecord } from '@/lib/codex-data';

const CATEGORIES = ['all', 'Weapons', 'Shields', 'Headwear', 'Armor', 'Accessories'] as const;
const WEAPON_SUBTYPES = ['all', 'Dagger', 'Sword', 'Spear', 'Axes', 'Staves', 'Bows'] as const;

type SortField = 'name' | 'pAtk' | 'mAtk' | 'pDef' | 'mDef' | 'weight' | 'cost';

export function EquipmentExplorer({
  items,
  initialQuery = '',
}: {
  items: Bd2EquipmentRecord[];
  initialQuery?: string;
}) {
  const [viewMode, setViewMode] = useViewMode('bd2_view_equipment', 'table');
  const { isBookmarked, countByPrefix } = useBookmarks();

  const [search, setSearch] = useState(initialQuery);
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('all');
  const [subtype, setSubtype] = useState<(typeof WEAPON_SUBTYPES)[number]>('all');
  const [favOnly, setFavOnly] = useState(false);
  const [sortKey, setSortKey] = useState<SortField>('name');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [selectedItem, setSelectedItem] = useState<Bd2EquipmentRecord | null>(null);

  const favCount = countByPrefix('bd2:equipment:');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = items.filter((item) => {
      if (favOnly && !isBookmarked(`bd2:equipment:${item.id}`)) return false;
      if (category !== 'all' && item.category !== category) return false;
      const itemSub = item.subCategory || item.subtype || item.type || '';
      if (subtype !== 'all' && itemSub !== subtype) return false;
      if (!q) return true;
      return `${item.name} ${item.category} ${itemSub} ${item.effect ?? ''} ${item.acquire ?? ''} ${item.source ?? ''}`
        .toLowerCase()
        .includes(q);
    });

    const dir = sortDir === 'asc' ? 1 : -1;
    return [...list].sort((a, b) => {
      if (sortKey === 'name') {
        return a.name.localeCompare(b.name) * dir;
      }
      const va = Number(a[sortKey] ?? (sortKey === 'cost' ? a.price : 0)) || 0;
      const vb = Number(b[sortKey] ?? (sortKey === 'cost' ? b.price : 0)) || 0;
      return va !== vb ? (va - vb) * dir : a.name.localeCompare(b.name);
    });
  }, [items, search, category, subtype, favOnly, sortKey, sortDir, isBookmarked]);

  function toggleSort(key: SortField) {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'name' || key === 'weight' ? 'asc' : 'desc');
    }
  }

  return (
    <>
      <section className="filter-card" aria-label="Filter Bravely Default II equipment">
        <div className="filter-grid filter-grid-3">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search equipment name, trait, source..."
            ariaLabel="Search equipment"
          />

          <select
            className="search-input"
            style={{ paddingLeft: '0.85rem' }}
            value={subtype}
            onChange={(e) => {
              const next = e.target.value as (typeof WEAPON_SUBTYPES)[number];
              setSubtype(next);
              if (next !== 'all') setCategory('Weapons');
            }}
            aria-label="Filter weapon subcategory"
          >
            <option value="all">All Subtypes</option>
            {WEAPON_SUBTYPES.filter((s) => s !== 'all').map((s) => (
              <option key={s} value={s}>
                Weapon: {s}
              </option>
            ))}
          </select>

          <div className="filter-pills" role="group" aria-label="Filter equipment category">
            {CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                className={`filter-pill ${category === c ? 'active' : ''}`}
                aria-pressed={category === c}
                onClick={() => {
                  setCategory(c);
                  if (c !== 'Weapons' && c !== 'all') setSubtype('all');
                }}
              >
                {c === 'all' ? 'All' : c}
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
            Showing <strong style={{ color: 'var(--text-primary)' }}>{filtered.length}</strong> of {items.length} items
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
            {(search || category !== 'all' || subtype !== 'all' || favOnly) && (
              <button
                type="button"
                className="btn-ghost"
                onClick={() => {
                  setSearch('');
                  setCategory('all');
                  setSubtype('all');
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
          <p style={{ color: 'var(--text-muted)' }}>No equipment matches your current filters.</p>
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              setSearch('');
              setCategory('all');
              setSubtype('all');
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
                <th>
                  <button type="button" className={`th-sort-btn ${sortKey === 'name' ? 'active' : ''}`} onClick={() => toggleSort('name')}>
                    Item <SortIcon dir={sortKey === 'name' ? sortDir : null} />
                  </button>
                </th>
                <th>Category</th>
                {([
                  ['pAtk', 'P.Atk'],
                  ['mAtk', 'M.Atk'],
                  ['pDef', 'P.Def'],
                  ['mDef', 'M.Def'],
                  ['weight', 'Wt'],
                  ['cost', 'Price'],
                ] as [SortField, string][]).map(([k, l]) => (
                  <th key={k}>
                    <button type="button" className={`th-sort-btn ${sortKey === k ? 'active' : ''}`} onClick={() => toggleSort(k)}>
                      {l} <SortIcon dir={sortKey === k ? sortDir : null} />
                    </button>
                  </th>
                ))}
                <th>Effect &amp; Source</th>
                <th>★</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => {
                const sub = item.subCategory || item.subtype || item.category;
                const price = item.cost ?? item.price;
                const src = item.acquire || item.source;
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
                    <td style={{ fontWeight: 600, whiteSpace: 'nowrap', color: 'var(--crystal)' }}>{item.name}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <span className="role-badge">{sub}</span>
                    </td>
                    <td>{item.pAtk ?? 0}</td>
                    <td>{item.mAtk ?? 0}</td>
                    <td>{item.pDef ?? 0}</td>
                    <td>{item.mDef ?? 0}</td>
                    <td>{item.weight ?? 0}</td>
                    <td style={{ whiteSpace: 'nowrap', color: 'var(--gold)' }}>
                      {price && price > 0 ? `${price.toLocaleString()} pg` : '—'}
                    </td>
                    <td style={{ color: 'var(--text-secondary)', fontSize: '0.84rem' }}>
                      {item.effect || item.description || '—'}
                      {src && src !== '?' && (
                        <div style={{ color: 'var(--text-muted)', marginTop: '0.2rem' }}>Source: {src}</div>
                      )}
                    </td>
                    <td>
                      <BookmarkButton entityId={`bd2:equipment:${item.id}`} compact />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <section className="card-grid" aria-label="BD2 equipment grid">
          {filtered.map((item) => {
            const sub = item.subCategory || item.subtype || item.category;
            const price = item.cost ?? item.price;
            const src = item.acquire || item.source;
            return (
              <article
                key={item.id}
                className="codex-card codex-card-interactive"
                style={{ cursor: 'pointer' }}
                tabIndex={0}
                onClick={() => setSelectedItem(item)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedItem(item);
                  }
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                  <div>
                    <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem' }}>{item.name}</h2>
                    <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      {item.category} · {sub} · Wt {item.weight ?? 0}
                    </p>
                  </div>
                  {price && price > 0 ? (
                    <span className="role-badge" style={{ borderColor: 'var(--border-gold)', color: 'var(--gold)', background: 'var(--gold-soft)' }}>
                      {price.toLocaleString()} pg
                    </span>
                  ) : null}
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', fontSize: '0.76rem' }}>
                  {(['pAtk', 'mAtk', 'pDef', 'mDef', 'aim', 'crit', 'evasion', 'speed'] as const)
                    .filter((k) => Number(item[k] ?? 0) !== 0)
                    .map((k) => (
                      <span key={k} className="stat-chip" style={{ padding: '0.18rem 0.5rem' }}>
                        {k}: <strong>{item[k]}</strong>
                      </span>
                    ))}
                </div>

                {(item.effect || item.description) && (
                  <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                    {item.effect || item.description}
                  </p>
                )}

                {src && src !== '?' && (
                  <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Source: {src}</p>
                )}

                <div style={{ marginTop: 'auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.78rem', color: 'var(--crystal)' }}>Inspect Gear →</span>
                  <BookmarkButton entityId={`bd2:equipment:${item.id}`} />
                </div>
              </article>
            );
          })}
        </section>
      )}

      <DetailModal
        isOpen={Boolean(selectedItem)}
        onClose={() => setSelectedItem(null)}
        title={selectedItem?.name ?? ''}
        subtitle={
          selectedItem
            ? `${selectedItem.category} · ${selectedItem.subCategory || selectedItem.subtype || selectedItem.category} · Weight ${selectedItem.weight ?? 0}`
            : undefined
        }
        badges={
          selectedItem && (
            <>
              <span className="role-badge">{selectedItem.subCategory || selectedItem.subtype || selectedItem.category}</span>
              {(selectedItem.cost ?? selectedItem.price) ? (
                <span className="role-badge" style={{ borderColor: 'var(--border-gold)', color: 'var(--gold)', background: 'var(--gold-soft)' }}>
                  {(selectedItem.cost ?? selectedItem.price)!.toLocaleString()} pg
                </span>
              ) : null}
            </>
          )
        }
        headerAction={
          selectedItem && <BookmarkButton entityId={`bd2:equipment:${selectedItem.id}`} />
        }
      >
        {selectedItem && (
          <>
            {(selectedItem.effect || selectedItem.description) && (
              <p style={{ fontSize: '0.94rem', color: 'var(--text-primary)' }}>
                {selectedItem.effect || selectedItem.description}
              </p>
            )}

            <div className="aptitude-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(115px, 1fr))' }}>
              <div className="aptitude-cell"><span>P.Atk</span><strong>{selectedItem.pAtk ?? 0}</strong></div>
              <div className="aptitude-cell"><span>M.Atk</span><strong>{selectedItem.mAtk ?? 0}</strong></div>
              <div className="aptitude-cell"><span>P.Def</span><strong>{selectedItem.pDef ?? 0}</strong></div>
              <div className="aptitude-cell"><span>M.Def</span><strong>{selectedItem.mDef ?? 0}</strong></div>
              <div className="aptitude-cell"><span>Aim</span><strong>{selectedItem.aim ?? 0}</strong></div>
              <div className="aptitude-cell"><span>Crit</span><strong>{selectedItem.crit ?? 0}</strong></div>
              <div className="aptitude-cell"><span>Evasion</span><strong>{selectedItem.evasion ?? 0}</strong></div>
              <div className="aptitude-cell"><span>Speed</span><strong>{selectedItem.speed ?? 0}</strong></div>
            </div>

            {(selectedItem.acquire || selectedItem.source) && (
              <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                <strong>Source:</strong> {selectedItem.acquire || selectedItem.source}
              </p>
            )}
          </>
        )}
      </DetailModal>
    </>
  );
}
