'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { BuildVoteButton } from '@/components/BuildVoteButton';
import { ClearIcon } from '@/components/Icons';
import { authClient } from '@/lib/auth-client';
import type { Bd2AbilityRecord, Bd2JobRecord, PartyMemberSlot, PublicBuildView } from '@/lib/codex-data';

const PARTY_CHARACTERS: PartyMemberSlot['character'][] = ['Seth', 'Gloria', 'Elvis', 'Adelle'];

function createDefaultMembers(jobs: Bd2JobRecord[]): PartyMemberSlot[] {
  const fallbackJob = jobs[0]?.name ?? 'Freelancer';
  return PARTY_CHARACTERS.map((character, idx) => ({
    character,
    mainJob: jobs[idx]?.name ?? fallbackJob,
    subJob: jobs[(idx + 1) % Math.max(jobs.length, 1)]?.name ?? fallbackJob,
    passives: [],
    notes: '',
  }));
}

export function BuildsHub({
  initialBuilds,
  jobs,
  supportAbilities,
}: {
  initialBuilds: PublicBuildView[];
  jobs: Bd2JobRecord[];
  supportAbilities: Bd2AbilityRecord[];
}) {
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const [builds, setBuilds] = useState(initialBuilds);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [members, setMembers] = useState<PartyMemberSlot[]>(() => createDefaultMembers(jobs));
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const passiveNames = supportAbilities.map((a) => `${a.name} (${a.job})`);

  function updateMember(index: number, patch: Partial<PartyMemberSlot>) {
    setMembers((prev) => prev.map((m, i) => (i === index ? { ...m, ...patch } : m)));
  }

  function addPassive(index: number, passiveLabel: string) {
    if (!passiveLabel) return;
    setMembers((prev) =>
      prev.map((m, i) => {
        if (i !== index) return m;
        if (m.passives.includes(passiveLabel) || m.passives.length >= 5) return m;
        return { ...m, passives: [...m.passives, passiveLabel] };
      })
    );
  }

  function removePassive(index: number, passiveLabel: string) {
    setMembers((prev) =>
      prev.map((m, i) =>
        i === index ? { ...m, passives: m.passives.filter((p) => p !== passiveLabel) } : m
      )
    );
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/builds', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, description, members }),
      });
      const payload = (await res.json()) as { id?: string; error?: string };
      if (!res.ok || !payload.id) {
        setError(payload.error || 'Could not publish build.');
        return;
      }

      const listRes = await fetch('/api/builds');
      if (listRes.ok) {
        const refreshed = (await listRes.json()) as { builds?: PublicBuildView[] };
        if (refreshed.builds) setBuilds(refreshed.builds);
      }

      setShowForm(false);
      setTitle('');
      setDescription('');
      setMembers(createDefaultMembers(jobs));
      router.push(`/bd2/builds/${encodeURIComponent(payload.id)}`);
    } catch {
      setError('Failed to save build.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <section className="filter-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.85rem' }}>
        <div>
          <strong style={{ fontSize: '1rem' }}>4-Character Party Builds</strong>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            Configure Seth, Gloria, Elvis, and Adelle (Main Job + Sub Job + Passives) and share with a clean link.
          </p>
        </div>

        {session?.user ? (
          <button
            type="button"
            className="btn-primary"
            onClick={() => setShowForm((v) => !v)}
          >
            {showForm ? 'Close Builder' : '+ New Party Build'}
          </button>
        ) : (
          <Link href="/auth?next=/bd2/builds" className="btn-primary">
            Sign In to Create Build
          </Link>
        )}
      </section>

      {showForm && session?.user && (
        <form onSubmit={handleCreate} className="codex-card" style={{ marginBottom: '1.5rem' }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem' }}>Publish New Party Setup</h2>

          <div style={{ display: 'grid', gap: '0.85rem' }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', fontSize: '0.86rem' }}>
              <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Build Title</span>
              <input
                type="text"
                required
                minLength={3}
                maxLength={100}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Endgame Phantom / Bravebearer Crit Sweeper"
                className="search-input"
                style={{ paddingLeft: '0.9rem' }}
              />
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', fontSize: '0.86rem' }}>
              <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Strategy Summary</span>
              <textarea
                rows={3}
                maxLength={1000}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Turn order, BP generation loop, elemental weaknesses targeted..."
                className="search-input"
                style={{ paddingLeft: '0.9rem' }}
              />
            </label>
          </div>

          <div className="card-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))' }}>
            {members.map((member, idx) => (
              <div
                key={member.character}
                style={{
                  padding: '0.95rem',
                  borderRadius: '10px',
                  background: 'var(--bg-surface-elevated)',
                  border: '1px solid var(--border-subtle)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.6rem',
                }}
              >
                <strong style={{ fontFamily: 'var(--font-display)', color: 'var(--crystal)' }}>
                  {member.character}
                </strong>

                <label style={{ fontSize: '0.8rem', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                  <span>Main Job</span>
                  <select
                    className="search-input"
                    style={{ paddingLeft: '0.7rem' }}
                    value={member.mainJob}
                    onChange={(e) => updateMember(idx, { mainJob: e.target.value })}
                  >
                    {jobs.map((j) => (
                      <option key={j.id} value={j.name}>
                        {j.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label style={{ fontSize: '0.8rem', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                  <span>Sub Job</span>
                  <select
                    className="search-input"
                    style={{ paddingLeft: '0.7rem' }}
                    value={member.subJob}
                    onChange={(e) => updateMember(idx, { subJob: e.target.value })}
                  >
                    {jobs.map((j) => (
                      <option key={j.id} value={j.name}>
                        {j.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label style={{ fontSize: '0.8rem', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                  <span>Add Passive ({member.passives.length}/5)</span>
                  <select
                    className="search-input"
                    style={{ paddingLeft: '0.7rem' }}
                    value=""
                    onChange={(e) => addPassive(idx, e.target.value)}
                  >
                    <option value="">Select support ability...</option>
                    {passiveNames.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </label>

                {member.passives.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem' }}>
                    {member.passives.map((p) => (
                      <button
                        key={p}
                        type="button"
                        className="filter-pill"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.74rem', padding: '0.2rem 0.5rem' }}
                        onClick={() => removePassive(idx, p)}
                        title="Remove passive"
                        aria-label={`Remove passive ${p}`}
                      >
                        <span>{p}</span>
                        <ClearIcon size={11} />
                      </button>
                    ))}
                  </div>
                )}

                <input
                  type="text"
                  maxLength={240}
                  value={member.notes ?? ''}
                  onChange={(e) => updateMember(idx, { notes: e.target.value })}
                  placeholder="Role / weapon note (optional)"
                  className="search-input"
                  style={{ paddingLeft: '0.7rem', fontSize: '0.82rem' }}
                />
              </div>
            ))}
          </div>

          {error && <p style={{ color: 'var(--red)', fontSize: '0.86rem' }}>{error}</p>}

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? 'Publishing...' : 'Publish Build'}
            </button>
          </div>
        </form>
      )}

      {builds.length === 0 ? (
        <section className="codex-card" style={{ textAlign: 'center', padding: '2.5rem 1.25rem' }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem' }}>No community builds yet</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Sign in and publish the first 4-character Bravely Default II party build!
          </p>
        </section>
      ) : (
        <section className="card-grid" aria-label="Published community builds">
          {builds.map((b) => (
            <article key={b.id} className="codex-card codex-card-interactive">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.65rem' }}>
                <div>
                  <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.15rem' }}>
                    <Link href={`/bd2/builds/${encodeURIComponent(b.id)}`} style={{ color: 'var(--crystal)' }}>
                      {b.title}
                    </Link>
                  </h2>
                  <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    By <strong>{b.authorName}</strong> · {new Date(b.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <BuildVoteButton buildId={b.id} initialCount={b.upvotesCount} initialVoted={b.viewerVoted} />
              </div>

              {b.description && (
                <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>{b.description}</p>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '0.45rem' }}>
                {b.members.map((m) => (
                  <div
                    key={m.character}
                    style={{
                      padding: '0.45rem 0.6rem',
                      borderRadius: '8px',
                      background: 'var(--bg-surface-elevated)',
                      border: '1px solid var(--border-subtle)',
                      fontSize: '0.78rem',
                    }}
                  >
                    <strong style={{ color: 'var(--gold)' }}>{m.character}:</strong> {m.mainJob} / {m.subJob}
                  </div>
                ))}
              </div>

              <Link href={`/bd2/builds/${encodeURIComponent(b.id)}`} className="btn-primary" style={{ marginTop: 'auto', alignSelf: 'flex-start' }}>
                Inspect &amp; Comment →
              </Link>
            </article>
          ))}
        </section>
      )}
    </>
  );
}
