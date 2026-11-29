'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { SearchResultItem } from '@/lib/codex-data';

const KIND_LABELS: Record<string, string> = {
  all: 'All Kinds',
  job: 'Jobs',
  ability: 'Abilities',
  equipment: 'Equipment',
  enemy: 'Bestiary',
  quest: 'Quests',
  bnd_card: "B 'n' D Cards",
};

export function Bd2QuickSearch() {
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState('all');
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
          `/api/search?game=bd2&kind=${encodeURIComponent(kind)}&q=${encodeURIComponent(trimmed)}&limit=18`,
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
  }, [query, kind]);

  return (
    <section className="filter-card" aria-label="Server-side Bravely Default II global search">
      <div className="filter-grid">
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
            placeholder="Search across all 1,166 BD2 entries (e.g. Bravebearer, Godspeed Strike, Selene)..."
            aria-label="Global Bravely Default II search"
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

        <div className="filter-pills" role="group" aria-label="Filter search by entity kind">
          {Object.entries(KIND_LABELS).map(([k, label]) => (
            <button
              key={k}
              type="button"
              className={`filter-pill ${kind === k ? 'active' : ''}`}
              onClick={() => setKind(k)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {query.trim().length > 0 && (
        <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid var(--border-subtle)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            <span>
              {loading
                ? 'Searching...'
                : `Found ${results.length} matching entries`}
            </span>
            {source && <span>Source: {source}</span>}
          </div>

          {results.length === 0 && !loading ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>No matching records found.</p>
          ) : (
            <div className="card-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '0.8rem' }}>
              {results.map((item) => (
                <div key={item.id} className="codex-card" style={{ padding: '0.9rem', gap: '0.45rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                    <span className="role-badge">{KIND_LABELS[item.kind] ?? item.kind}</span>
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{item.category}</span>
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
