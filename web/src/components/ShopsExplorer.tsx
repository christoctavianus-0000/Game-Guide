'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { SearchInput } from '@/components/SearchInput';
import type { Bd2ShopRecord } from '@/lib/codex-data';

const SHOP_CATS = ['all', 'Consumable', 'Weapons', 'Shields', 'Headwear', 'Armor', 'Accessories'] as const;

export function ShopsExplorer({
  shops,
  initialTown = '',
}: {
  shops: Bd2ShopRecord[];
  initialTown?: string;
}) {
  const defaultTown =
    shops.find((s) => s.id === initialTown)?.id ?? shops[0]?.id ?? '';
  const [townId, setTownId] = useState(defaultTown);
  const [category, setCategory] = useState<(typeof SHOP_CATS)[number]>('all');
  const [search, setSearch] = useState('');

  const activeShop = useMemo(
    () => shops.find((s) => s.id === townId) ?? shops[0] ?? null,
    [shops, townId]
  );

  const items = useMemo(() => {
    if (!activeShop) return [];
    const q = search.trim().toLowerCase();
    return (activeShop.inventory ?? []).filter((item) => {
      if (category !== 'all' && item.category !== category) return false;
      if (!q) return true;
      return `${item.name} ${item.category} ${item.description ?? ''}`.toLowerCase().includes(q);
    });
  }, [activeShop, category, search]);

  return (
    <>
      <section className="filter-card" aria-label="Filter town shops">
        <div className="filter-grid" style={{ gridTemplateColumns: 'minmax(200px, 1fr) minmax(180px, 240px) auto' }}>
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search item in current town shop..."
            ariaLabel="Search shop items"
          />

          <select
            className="search-input"
            style={{ paddingLeft: '0.85rem' }}
            value={townId}
            onChange={(e) => setTownId(e.target.value)}
            aria-label="Select town market"
          >
            {shops.map((shop) => (
              <option key={shop.id} value={shop.id}>
                {shop.town} ({shop.inventory?.length ?? 0} items)
              </option>
            ))}
          </select>

          <div className="filter-pills" role="group" aria-label="Filter shop category">
            {SHOP_CATS.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`filter-pill ${category === cat ? 'active' : ''}`}
                onClick={() => setCategory(cat)}
              >
                {cat === 'all' ? 'All Items' : cat}
              </button>
            ))}
          </div>
        </div>
      </section>

      {activeShop && (
        <section className="codex-card" style={{ marginBottom: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
            <div>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem' }}>{activeShop.name}</h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem' }}>{activeShop.description}</p>
            </div>
            <span className="role-badge">
              {activeShop.chapter} · {activeShop.region}
            </span>
          </div>
        </section>
      )}

      <div className="table-wrap">
        <table className="codex-table">
          <thead>
            <tr>
              <th>Item</th>
              <th>Category</th>
              <th>Price</th>
              <th>Description</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id}>
                <td style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>
                  {item.isEquipment ? (
                    <Link href={`/bd2/equipment?q=${encodeURIComponent(item.name)}`} style={{ color: 'var(--crystal)' }}>
                      {item.name} →
                    </Link>
                  ) : (
                    item.name
                  )}
                </td>
                <td>
                  <span className="role-badge">{item.category}</span>
                </td>
                <td style={{ whiteSpace: 'nowrap', color: 'var(--gold)', fontWeight: 600 }}>
                  {item.price ? `${Number(item.price).toLocaleString()} pg` : '—'}
                </td>
                <td style={{ color: 'var(--text-secondary)' }}>{item.description || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
