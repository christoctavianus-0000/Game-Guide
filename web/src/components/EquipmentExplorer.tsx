'use client';

import { useMemo, useState } from 'react';
import { SearchInput } from '@/components/SearchInput';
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
  const [search, setSearch] = useState(initialQuery);
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('all');
  const [subtype, setSubtype] = useState<(typeof WEAPON_SUBTYPES)[number]>('all');
  const [sortKey, setSortKey] = useState<SortField>('name');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = items.filter((item) => {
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
  }, [items, search, category, subtype, sortKey, sortDir]);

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
        <div className="filter-grid" style={{ gridTemplateColumns: 'minmax(200px, 1fr) minmax(150px, 200px) auto' }}>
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
                onClick={() => {
                  setCategory(c);
                  if (c !== 'Weapons' && c !== 'all') setSubtype('all');
                }}
              >
                {c === 'all' ? 'All' : c}
              </button>
            ))}
          </div>
        </div>

        <div style={{ marginTop: '0.85rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.86rem', color: 'var(--text-muted)' }}>
          <span>
            Showing <strong style={{ color: 'var(--text-primary)' }}>{filtered.length}</strong> of {items.length} items
          </span>
          {(search || category !== 'all' || subtype !== 'all') && (
            <button
              type="button"
              className="btn-ghost"
              onClick={() => {
                setSearch('');
                setCategory('all');
                setSubtype('all');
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
                ['name', 'Item'],
              ] as [SortField, string][]).map(([k, l]) => (
                <th key={k}>
                  <button type="button" onClick={() => toggleSort(k)} style={{ background: 'none', border: 'none', color: sortKey === k ? 'var(--crystal)' : 'inherit', font: 'inherit', textTransform: 'inherit', cursor: 'pointer' }}>
                    {l} {sortKey === k ? (sortDir === 'asc' ? '▲' : '▼') : '↕'}
                  </button>
                </th>
              ))}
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
                  <button type="button" onClick={() => toggleSort(k)} style={{ background: 'none', border: 'none', color: sortKey === k ? 'var(--crystal)' : 'inherit', font: 'inherit', textTransform: 'inherit', cursor: 'pointer' }}>
                    {l} {sortKey === k ? (sortDir === 'asc' ? '▲' : '▼') : '↕'}
                  </button>
                </th>
              ))}
              <th>Effect &amp; Source</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((item) => {
              const sub = item.subCategory || item.subtype || item.category;
              const price = item.cost ?? item.price;
              const src = item.acquire || item.source;
              return (
                <tr key={item.id}>
                  <td style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>{item.name}</td>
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
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
