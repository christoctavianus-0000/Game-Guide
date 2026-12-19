'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { SearchInput } from '@/components/SearchInput';
import type { SearchResultItem } from '@/lib/codex-data';

export function GameQuickSearch({
  game,
  placeholder,
  ariaLabel,
  sectionLabel,
  kindLabels,
  defaultKind = 'all',
  noun = 'entries',
  emptyText = 'No matching records found.',
  badgeMode = 'role',
}: {
  game: 'bd2' | 'digimon' | 'octopath';
  placeholder: string;
  ariaLabel: string;
  sectionLabel: string;
  kindLabels?: Record<string, string>;
  defaultKind?: string;
  noun?: string;
  emptyText?: string;
  badgeMode?: 'role' | 'specialty';
}) {
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState(defaultKind);
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [source, setSource] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      setSource(null);
      setError(null);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(
          `/api/search?game=${encodeURIComponent(game)}&kind=${encodeURIComponent(kind)}&q=${encodeURIComponent(trimmed)}&limit=18`,
          { signal: controller.signal }
        );
        if (!res.ok) {
          throw new Error(`Search failed (${res.status})`);
        }
        const payload = (await res.json()) as { items?: SearchResultItem[]; source?: string };
        if (controller.signal.aborted) return;
        setResults(payload.items ?? []);
        setSource(payload.source ?? null);
      } catch (err) {
        if ((err as Error).name === 'AbortError' || controller.signal.aborted) return;
        setResults([]);
        setSource(null);
        setError('Search is temporarily unavailable. Please try again.');
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 180);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [game, query, kind]);

  const hasKinds = kindLabels && Object.keys(kindLabels).length > 1;

  return (
    <section className="filter-card" aria-label={sectionLabel}>
      <div className={hasKinds ? 'filter-grid filter-grid-2' : undefined}>
        <SearchInput
          value={query}
          onChange={setQuery}
          placeholder={placeholder}
          ariaLabel={ariaLabel}
        />

        {hasKinds && (
          <div className="filter-pills" role="group" aria-label="Filter search by entity kind">
            {Object.entries(kindLabels).map(([k, label]) => (
              <button
                key={k}
                type="button"
                className={`filter-pill ${kind === k ? 'active' : ''}`}
                aria-pressed={kind === k}
                onClick={() => setKind(k)}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </div>

      {query.trim().length > 0 && (
        <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid var(--border-subtle)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            <span>
              {loading
                ? 'Searching...'
                : error
                  ? error
                  : `Found ${results.length} matching ${noun}`}
            </span>
            {source && !error && <span>Source: {source}</span>}
          </div>

          {error ? (
            <p style={{ color: 'var(--red)', fontSize: '0.9rem' }}>{error}</p>
          ) : results.length === 0 && !loading ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>{emptyText}</p>
          ) : (
            <div className="card-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '0.8rem' }}>
              {results.map((item) => (
                <div key={item.id} className="codex-card" style={{ padding: '0.9rem', gap: '0.45rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                    {badgeMode === 'specialty' ? (
                      <>
                        <span className={`spec-badge spec-${item.category.toLowerCase()}`}>{item.category}</span>
                        <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Card</span>
                      </>
                    ) : (
                      <>
                        <span className="role-badge">{kindLabels?.[item.kind] ?? item.kind}</span>
                        <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{item.category}</span>
                      </>
                    )}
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
