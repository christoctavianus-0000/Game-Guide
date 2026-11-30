'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { BookmarkButton } from '@/components/BookmarkButton';
import { SearchInput } from '@/components/SearchInput';
import type { OctopathCharacterRecord, OctopathJobRecord } from '@/lib/octopath-data';

export function OctopathCharactersExplorer({
  characters,
  jobs,
}: {
  characters: OctopathCharacterRecord[];
  jobs: OctopathJobRecord[];
}) {
  const [search, setSearch] = useState('');
  const [jobFilter, setJobFilter] = useState('all');

  const uniqueJobs = useMemo(() => {
    return Array.from(new Set(characters.map((c) => c.job).filter(Boolean))).sort();
  }, [characters]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return characters.filter((c) => {
      if (jobFilter !== 'all' && c.job !== jobFilter) return false;
      if (!q) return true;
      const hay = [
        c.name,
        c.title,
        c.job,
        c.weapons,
        c.unlock,
        ...(c.skills ?? []).map((s) => `${s.name} ${s.description}`),
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [characters, search, jobFilter]);

  return (
    <>
      <section className="filter-card" aria-label="Filter Octopath travelers">
        <div className="filter-grid">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search traveler, job, weapon, skill, or unlock chapter..."
            ariaLabel="Search Octopath travelers"
          />
          <select
            className="search-input"
            style={{ paddingLeft: '0.85rem' }}
            value={jobFilter}
            onChange={(e) => setJobFilter(e.target.value)}
            aria-label="Filter travelers by job"
          >
            <option value="all">All Jobs ({uniqueJobs.length})</option>
            {uniqueJobs.map((j) => (
              <option key={j} value={j}>
                {j}
              </option>
            ))}
          </select>
        </div>

        <div style={{ marginTop: '0.85rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.86rem', color: 'var(--text-muted)' }}>
          <span>
            Showing <strong style={{ color: 'var(--text-primary)' }}>{filtered.length}</strong> of {characters.length} travelers
          </span>
          {(search || jobFilter !== 'all') && (
            <button
              type="button"
              className="btn-ghost"
              onClick={() => {
                setSearch('');
                setJobFilter('all');
              }}
            >
              Reset Filters
            </button>
          )}
        </div>
      </section>

      <section className="card-grid" aria-label="Travelers grid" style={{ marginBottom: '2rem' }}>
        {filtered.map((c) => (
          <article key={c.id} className="codex-card codex-card-interactive">
            <div style={{ display: 'flex', gap: '0.85rem', alignItems: 'center' }}>
              <Link href={`/octopath/characters/${c.id}`} style={{ flexShrink: 0 }}>
                <img
                  src={c.portraitPath}
                  alt={`${c.name} portrait`}
                  width={68}
                  height={68}
                  loading="lazy"
                  style={{
                    width: '68px',
                    height: '68px',
                    objectFit: 'cover',
                    borderRadius: '10px',
                    border: '1px solid var(--border-card)',
                    background: 'var(--bg-abyss)',
                  }}
                />
              </Link>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                  <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.16rem' }}>
                    <Link href={`/octopath/characters/${c.id}`}>{c.name}</Link>
                  </h2>
                  <span className="role-badge">{c.job}</span>
                </div>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                  Weapons: <strong style={{ color: 'var(--text-primary)' }}>{c.weapons || '—'}</strong> · {c.skills.length} skills
                </p>
              </div>
              <img
                src={c.spritePath}
                alt=""
                width={38}
                height={44}
                loading="lazy"
                aria-hidden="true"
                style={{ imageRendering: 'pixelated', objectFit: 'contain' }}
              />
            </div>

            {c.unlock && (
              <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>{c.unlock}</p>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', paddingTop: '0.35rem' }}>
              <Link href={`/octopath/characters/${c.id}`} className="btn-primary">
                View Skills &amp; Amity →
              </Link>
              <BookmarkButton entityId={`octopath:character:${c.id}`} />
            </div>
          </article>
        ))}
      </section>

      {jobs.length > 0 && (
        <details className="filter-card" open>
          <summary style={{ cursor: 'pointer', fontWeight: 700, color: 'var(--crystal)', fontSize: '1.05rem' }}>
            Protagonist Base Jobs ({jobs.length} Classic Jobs)
          </summary>
          <div className="card-grid" style={{ marginTop: '1rem' }}>
            {jobs.map((job) => (
              <article key={job.id} id={`job-${job.id}`} className="codex-card">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  {job.jobIconPath && (
                    <img
                      src={job.jobIconPath}
                      alt=""
                      width={36}
                      height={36}
                      style={{ objectFit: 'contain' }}
                    />
                  )}
                  <div>
                    <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem' }}>{job.name}</h3>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      Weapons: <strong style={{ color: 'var(--text-primary)' }}>{job.weapons}</strong> · {job.skills.length} skills
                    </p>
                  </div>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                  {job.skills.map((s) => (
                    <Link
                      key={s.name}
                      href={`/octopath/skills?q=${encodeURIComponent(s.name)}`}
                      className="filter-pill"
                      style={{ fontSize: '0.75rem', padding: '0.2rem 0.55rem' }}
                    >
                      {s.name}
                    </Link>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </details>
      )}
    </>
  );
}
