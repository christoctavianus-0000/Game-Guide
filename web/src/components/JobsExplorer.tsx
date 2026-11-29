'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import type { Bd2JobRecord } from '@/lib/codex-data';

const ROLES = ['all', 'Attacker', 'Defender', 'Healer', 'Supporter', 'Specialist'] as const;
const WEAPON_KEYS = [
  ['sword', 'Swd'],
  ['dagger', 'Dag'],
  ['axe', 'Axe'],
  ['spear', 'Spr'],
  ['bow', 'Bow'],
  ['staff', 'Stf'],
  ['rod', 'Rod'],
  ['shield', 'Shd'],
] as const;

export function JobsExplorer({ jobs }: { jobs: Bd2JobRecord[] }) {
  const [search, setSearch] = useState('');
  const [role, setRole] = useState<(typeof ROLES)[number]>('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return jobs.filter((job) => {
      if (role !== 'all' && job.role !== role) return false;
      if (!q) return true;
      const hay = [
        job.name,
        job.jpName,
        job.romaji,
        job.role,
        job.asteriskHolder,
        job.unlockChapter,
        job.description,
        ...(job.specialties ?? []),
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [jobs, search, role]);

  return (
    <>
      <section className="filter-card" aria-label="Filter Bravely Default II jobs">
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
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by job, Asterisk holder, specialty..."
              aria-label="Search jobs"
            />
            {search && (
              <button
                type="button"
                className="clear-search-btn"
                onClick={() => setSearch('')}
                aria-label="Clear search"
              >
                ✕
              </button>
            )}
          </div>

          <div className="filter-pills" role="group" aria-label="Filter by role">
            {ROLES.map((r) => (
              <button
                key={r}
                type="button"
                className={`filter-pill ${role === r ? 'active' : ''}`}
                onClick={() => setRole(r)}
              >
                {r === 'all' ? 'All Roles' : r}
              </button>
            ))}
          </div>
        </div>

        <div style={{ marginTop: '0.85rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.86rem', color: 'var(--text-muted)' }}>
          <span>
            Showing <strong style={{ color: 'var(--text-primary)' }}>{filtered.length}</strong> of {jobs.length} Asterisk jobs
          </span>
          {(search || role !== 'all') && (
            <button
              type="button"
              className="btn-ghost"
              onClick={() => {
                setSearch('');
                setRole('all');
              }}
            >
              Reset Filters
            </button>
          )}
        </div>
      </section>

      <section className="card-grid" aria-label="Asterisk jobs grid">
        {filtered.map((job) => (
          <article key={job.id} className="codex-card codex-card-interactive">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
              <img
                src={`/assets/bd2/jobs/${job.id}.png`}
                alt={`${job.name} job crest`}
                width={48}
                height={48}
                style={{ borderRadius: '10px', objectFit: 'contain' }}
              />
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                  <div>
                    <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.18rem', fontWeight: 700 }}>
                      {job.name}
                    </h2>
                    {job.jpName && (
                      <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                        {job.jpName} {job.romaji ? `(${job.romaji})` : ''}
                      </p>
                    )}
                  </div>
                  <span className="role-badge">{job.role}</span>
                </div>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  {job.unlockChapter} · Holder: {job.asteriskHolder}
                </p>
              </div>
            </div>

            <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>{job.description}</p>

            {job.specialties && job.specialties.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                {job.specialties.map((spec) => (
                  <span
                    key={spec}
                    style={{
                      fontSize: '0.76rem',
                      padding: '0.16rem 0.5rem',
                      borderRadius: '6px',
                      background: 'var(--gold-soft)',
                      border: '1px solid var(--border-gold)',
                      color: 'var(--gold)',
                    }}
                  >
                    ★ {spec}
                  </span>
                ))}
              </div>
            )}

            <div className="aptitude-grid" aria-label="Weapon and shield aptitudes">
              {WEAPON_KEYS.map(([key, label]) => {
                const grade = job.aptitudes?.[key] ?? '—';
                return (
                  <div key={key} className="aptitude-cell">
                    <span style={{ color: 'var(--text-muted)' }}>{label}</span>
                    <span className={`grade-pill grade-${grade}`}>{grade}</span>
                  </div>
                );
              })}
            </div>

            <Link href={`/bd2/jobs/${job.id}`} className="btn-primary" style={{ marginTop: 'auto', alignSelf: 'flex-start' }}>
              View Lv. 1–15 Abilities →
            </Link>
          </article>
        ))}
      </section>
    </>
  );
}
