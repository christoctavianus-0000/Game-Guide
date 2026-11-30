'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { SearchResultItem } from '@/lib/codex-data';

export function DigimonQuickSearch() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [source, setSource] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      setSource(null);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/search?game=digimon&kind=card&q=${encodeURIComponent(trimmed)}&limit=18`,
          { signal: controller.signal }
        );
        if (!res.ok) return;
        const payload = (await res.json()) as { items: SearchResultItem[]; source: string };
        setResults(payload.items ?? []);
        setSource(payload.source ?? null);
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setResults([]);
        }
      } finally {
        setLoading(false);
      }
    }, 180);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  return (
    <section className="filter-card" aria-label="Search Digimon cards">
      <div className="search-box">
        <svg
          className="search-icon"
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
        <input
          type="search"
          className="search-input"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search all 301 Digimon & Option cards (e.g. Imperialdramon, Agumon, Net Worm, 001)..."
          aria-label="Search Digimon Card Battle database"
        />
        {query && (
          <button
            type="button"
            className="clear-search-btn"
            onClick={() => setQuery('')}
            aria-label="Clear search"
          >
            ✕
          </button>
        )}
      </div>

      {query.trim().length > 0 && (
        <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid var(--border-subtle)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            <span>{loading ? 'Searching...' : `Found ${results.length} matching cards`}</span>
            {source && <span>Source: {source}</span>}
          </div>

          {results.length === 0 && !loading ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>No matching cards found.</p>
          ) : (
            <div className="card-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '0.8rem' }}>
              {results.map((item) => (
                <div key={item.id} className="codex-card" style={{ padding: '0.9rem', gap: '0.45rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                    <span className={`spec-badge spec-${item.category.toLowerCase()}`}>{item.category}</span>
                    <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Card</span>
                  </div>
                  <strong style={{ fontSize: '0.98rem' }}>
                    {item.href ? (
                      <Link href={item.href} style={{ color: 'var(--crystal)' }}>
                        {item.name} →
                      </Link>
                    ) : (
                      item.name
                    )}
                  </strong>
                  <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>{item.summary}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
