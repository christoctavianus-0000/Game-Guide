'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { SearchInput } from '@/components/SearchInput';
import type { OctopathCrossLinks, OctopathShopRecord } from '@/lib/octopath-data';

type SortOrder = 'location-asc' | 'name-asc' | 'price-asc' | 'price-desc';

export function OctopathShopsExplorer({
  shops,
  crossLinks,
  initialTown = 'all',
  initialQuery = '',
}: {
  shops: OctopathShopRecord[];
  crossLinks: OctopathCrossLinks;
  initialTown?: string;
  initialQuery?: string;
}) {
  const [selectedShop, setSelectedShop] = useState(
    shops.some((s) => s.id === initialTown) ? initialTown : 'all'
  );
  const [search, setSearch] = useState(initialQuery);
  const [sortOrder, setSortOrder] = useState<SortOrder>('location-asc');

  const totalStock = useMemo(
    () => shops.reduce((sum, s) => sum + (s.items?.length ?? 0), 0),
    [shops]
  );

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list: {
      shopId: string;
      location: string;
      id: string;
      name: string;
      type: string;
      price: number;
      rarity: string;
    }[] = [];

    for (const shop of shops) {
      if (selectedShop !== 'all' && shop.id !== selectedShop) continue;
      for (const item of shop.items ?? []) {
        const hay = `${item.name} ${item.type ?? ''} ${shop.location} ${item.rarity ?? ''}`.toLowerCase();
        if (q && !hay.includes(q)) continue;
        list.push({
          shopId: shop.id,
          location: shop.location,
          id: item.id,
          name: item.name,
          type: item.type || 'Item',
          price: Number(item.price) || 0,
          rarity: item.rarity || '',
        });
      }
    }

    return list.sort((a, b) => {
      switch (sortOrder) {
        case 'name-asc':
          return a.name.localeCompare(b.name) || a.location.localeCompare(b.location);
        case 'price-asc':
          return a.price - b.price || a.name.localeCompare(b.name);
        case 'price-desc':
          return b.price - a.price || a.name.localeCompare(b.name);
        default:
          return a.location.localeCompare(b.location) || a.name.localeCompare(b.name);
      }
    });
  }, [shops, selectedShop, search, sortOrder]);

  return (
    <>
      <section className="filter-card" aria-label="Filter Octopath town shops">
        <div className="filter-grid filter-grid-equal-3">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search sold gear, mastery, consumable, or town..."
            ariaLabel="Search shop inventory"
          />

          <select
            className="search-input"
            style={{ paddingLeft: '0.85rem' }}
            value={selectedShop}
            onChange={(e) => setSelectedShop(e.target.value)}
            aria-label="Filter by town shop"
          >
            <option value="all">All {shops.length} Shops</option>
            {shops.map((s) => (
              <option key={s.id} value={s.id}>
                {s.location} ({s.items.length})
              </option>
            ))}
          </select>

          <select
            className="search-input"
            style={{ paddingLeft: '0.85rem' }}
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value as SortOrder)}
            aria-label="Sort shop inventory"
          >
            <option value="location-asc">Sort: Town (A–Z)</option>
            <option value="name-asc">Sort: Item Name (A–Z)</option>
            <option value="price-asc">Sort: Price Low–High</option>
            <option value="price-desc">Sort: Price High–Low</option>
          </select>
        </div>

        <div style={{ marginTop: '0.85rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.86rem', color: 'var(--text-muted)' }}>
          <span>
            Showing <strong style={{ color: 'var(--text-primary)' }}>{Math.min(rows.length, 300)}</strong> of {rows.length} matching ({totalStock} total stock entries)
          </span>
          {(search || selectedShop !== 'all') && (
            <button
              type="button"
              className="btn-ghost"
              onClick={() => {
                setSearch('');
                setSelectedShop('all');
              }}
            >
              Reset filters
            </button>
          )}
        </div>
      </section>

      <div className="table-wrap">
        <table className="codex-table" aria-label="Octopath town shop inventory">
          <thead>
            <tr>
              <th>Item Name</th>
              <th>Type</th>
              <th>Shop / Town</th>
              <th>Price</th>
              <th>Cross-Links</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={5} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                  <p style={{ marginBottom: '0.75rem' }}>No shop items match your search.</p>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => {
                      setSearch('');
                      setSelectedShop('all');
                    }}
                  >
                    Reset filters
                  </button>
                </td>
              </tr>
            ) : (
              rows.slice(0, 300).map((row, idx) => {
                const key = row.name.trim().toLowerCase();
                const hasEquip = Boolean(crossLinks.equipByName[key]);
                const npcList = crossLinks.npcsByItem[key] ?? [];
                return (
                  <tr key={`${row.shopId}-${row.id}-${idx}`}>
                    <td style={{ fontWeight: 600 }}>
                      {hasEquip ? (
                        <Link
                          href={`/octopath/equipment?q=${encodeURIComponent(row.name)}`}
                          style={{ color: 'var(--crystal)' }}
                        >
                          {row.name} →
                        </Link>
                      ) : (
                        row.name
                      )}
                      {row.rarity && (
                        <span style={{ marginLeft: '0.45rem', fontSize: '0.72rem', color: 'var(--gold)' }}>
                          ({row.rarity})
                        </span>
                      )}
                    </td>
                    <td>
                      <span className="role-badge">{row.type}</span>
                    </td>
                    <td style={{ color: 'var(--text-secondary)' }}>{row.location}</td>
                    <td style={{ fontFamily: 'var(--font-mono)', whiteSpace: 'nowrap', color: 'var(--gold)' }}>
                      {row.price > 0 ? `${row.price.toLocaleString()} L` : '—'}
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem' }}>
                        {hasEquip && (
                          <Link
                            href={`/octopath/equipment?q=${encodeURIComponent(row.name)}`}
                            className="filter-pill"
                            style={{ fontSize: '0.72rem', padding: '0.16rem 0.5rem' }}
                          >
                            Armory →
                          </Link>
                        )}
                        {npcList.slice(0, 2).map((npc) => (
                          <Link
                            key={`${row.id}-${npc.name}`}
                            href={`/octopath/npcs?q=${encodeURIComponent(row.name)}`}
                            className="filter-pill"
                            style={{ fontSize: '0.72rem', padding: '0.16rem 0.5rem', borderColor: 'var(--border-gold)', color: 'var(--gold)' }}
                          >
                            NPC: {npc.name} →
                          </Link>
                        ))}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {rows.length > 300 && (
        <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '0.75rem' }}>
          Showing first 300 of {rows.length} stock rows — pick a town above or filter by item name to see specific entries.
        </p>
      )}
    </>
  );
}
