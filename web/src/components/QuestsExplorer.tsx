'use client';

import { useEffect, useMemo, useState } from 'react';
import { SearchInput } from '@/components/SearchInput';
import { authClient } from '@/lib/auth-client';
import type { Bd2QuestRecord } from '@/lib/codex-data';

const LOCAL_QUESTS_KEY = 'bd2_web_quests_done';
const FILTERS = ['all', 'Prologue', 'Chapter 1', 'Chapter 2', 'Chapter 3', 'Chapter 4', 'Chapter 5', 'Chapter 6', 'pending', 'done'] as const;

export function QuestsExplorer({
  quests,
  initialQuery = '',
}: {
  quests: Bd2QuestRecord[];
  initialQuery?: string;
}) {
  const { data: session } = authClient.useSession();
  const [search, setSearch] = useState(initialQuery);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('all');
  const [doneMap, setDoneMap] = useState<Record<string, boolean>>({});
  const [syncStatus, setSyncStatus] = useState<'local' | 'cloud' | 'saving'>('local');

  useEffect(() => {
    let cancelled = false;

    async function loadProgress() {
      if (session?.user) {
        try {
          const res = await fetch('/api/progress?game=bd2&key=quests_done');
          if (res.ok) {
            const payload = (await res.json()) as { state?: Record<string, boolean> | null; authenticated?: boolean };
            if (!cancelled && payload.authenticated && payload.state) {
              setDoneMap(payload.state);
              setSyncStatus('cloud');
              return;
            }
          }
        } catch {
          // Fall back to local
        }
      }

      try {
        const raw = localStorage.getItem(LOCAL_QUESTS_KEY);
        const parsed = raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
        if (!cancelled) {
          setDoneMap(parsed && typeof parsed === 'object' ? parsed : {});
          setSyncStatus('local');
        }
      } catch {
        // Ignore storage errors
      }
    }

    loadProgress();
    return () => {
      cancelled = true;
    };
  }, [session?.user]);

  async function toggleQuestDone(questId: string) {
    const next = { ...doneMap };
    if (next[questId]) {
      delete next[questId];
    } else {
      next[questId] = true;
    }
    setDoneMap(next);

    try {
      localStorage.setItem(LOCAL_QUESTS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage error
    }

    if (session?.user) {
      setSyncStatus('saving');
      try {
        await fetch('/api/progress', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ gameSlug: 'bd2', progressKey: 'quests_done', state: next }),
        });
        setSyncStatus('cloud');
      } catch {
        setSyncStatus('local');
      }
    }
  }

  const completedCount = Object.keys(doneMap).filter((k) => doneMap[k]).length;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return quests.filter((quest) => {
      const isDone = Boolean(doneMap[quest.id]);
      if (filter === 'done' && !isDone) return false;
      if (filter === 'pending' && isDone) return false;
      if (filter !== 'all' && filter !== 'done' && filter !== 'pending' && quest.chapter !== filter) return false;
      if (!q) return true;
      return `${quest.name} ${quest.number ?? ''} ${quest.chapter} ${quest.location ?? ''} ${quest.client ?? ''} ${quest.reward ?? quest.rewards ?? ''}`
        .toLowerCase()
        .includes(q);
    });
  }, [quests, doneMap, filter, search]);

  return (
    <>
      <section className="filter-card" aria-label="Filter Bravely Default II quests">
        <div style={{ display: 'grid', gap: '1rem' }}>
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search quest name, number, client, location, or reward..."
            ariaLabel="Search side quests"
          />

          <div className="filter-pills" role="group" aria-label="Filter quests by chapter or completion status">
            {FILTERS.map((f) => (
              <button
                key={f}
                type="button"
                className={`filter-pill ${filter === f ? 'active' : ''}`}
                aria-pressed={filter === f}
                onClick={() => setFilter(f)}
              >
                {f === 'all'
                  ? 'All Chapters'
                  : f === 'pending'
                    ? 'Pending'
                    : f === 'done'
                      ? '✓ Completed'
                      : f}
              </button>
            ))}
          </div>
        </div>

        <div style={{ marginTop: '0.85rem', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', fontSize: '0.86rem', color: 'var(--text-muted)' }}>
          <span>
            Showing <strong style={{ color: 'var(--text-primary)' }}>{filtered.length}</strong> of {quests.length} · Completed:{' '}
            <strong style={{ color: 'var(--green)' }}>{completedCount}/{quests.length}</strong>
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
            {(search || filter !== 'all') && (
              <button
                type="button"
                className="btn-ghost"
                onClick={() => {
                  setSearch('');
                  setFilter('all');
                }}
              >
                Reset filters
              </button>
            )}
            <span>
              Sync:{' '}
              <strong style={{ color: syncStatus === 'cloud' ? 'var(--green)' : 'var(--crystal)' }}>
                {syncStatus === 'cloud'
                  ? 'Neon Cloud Synced'
                  : syncStatus === 'saving'
                    ? 'Saving to Neon...'
                    : 'Browser Local (Sign in to sync)'}
              </strong>
            </span>
          </div>
        </div>
      </section>

      {filtered.length === 0 ? (
        <div className="codex-card" style={{ textAlign: 'center', padding: '2rem', alignItems: 'center' }}>
          <p style={{ color: 'var(--text-muted)' }}>No quests match your current filters.</p>
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              setSearch('');
              setFilter('all');
            }}
          >
            Reset filters
          </button>
        </div>
      ) : (
      <section className="card-grid" aria-label="Side quest cards">
        {filtered.map((quest) => {
          const isDone = Boolean(doneMap[quest.id]);
          const rewardText = quest.reward || quest.rewards || '—';
          return (
            <article
              key={quest.id}
              className="codex-card"
              style={isDone ? { borderColor: 'rgba(16, 185, 129, 0.5)', opacity: 0.85 } : undefined}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                <span className="role-badge">
                  #{quest.number ?? '—'} · {quest.chapter}
                </span>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', cursor: 'pointer', fontSize: '0.84rem', fontWeight: 600 }}>
                  <input
                    type="checkbox"
                    checked={isDone}
                    onChange={() => toggleQuestDone(quest.id)}
                    style={{ width: '18px', height: '18px', accentColor: 'var(--green)' }}
                  />
                  <span style={{ color: isDone ? 'var(--green)' : 'var(--text-secondary)' }}>
                    {isDone ? 'Completed' : 'Mark Done'}
                  </span>
                </label>
              </div>

              <div>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem', textDecoration: isDone ? 'line-through' : undefined }}>
                  {quest.name}
                </h2>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  {quest.location || 'Unknown'} · Client: {quest.client || '—'}
                </p>
              </div>

              <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                {quest.objective || quest.description || '—'}
              </p>

              <div style={{ marginTop: 'auto', paddingTop: '0.55rem', borderTop: '1px solid var(--border-subtle)', fontSize: '0.84rem' }}>
                <span style={{ color: 'var(--text-muted)' }}>Reward: </span>
                <strong style={{ color: 'var(--gold)' }}>{rewardText}</strong>
              </div>
            </article>
          );
        })}
      </section>
      )}
    </>
  );
}
