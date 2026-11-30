'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { BuildVoteButton } from '@/components/BuildVoteButton';
import { authClient } from '@/lib/auth-client';
import type {
  OctopathCharacterRecord,
  OctopathEnemyRecord,
  OctopathPartySlot,
  PublicOctopathBuildView,
} from '@/lib/octopath-data';

const ROLES = ['Breaker', 'DPS', 'Healer', 'Buffer', 'Debuffer', 'Tank'] as const;

export function OctopathBuildsHub({
  initialBuilds,
  characters,
  bosses,
}: {
  initialBuilds: PublicOctopathBuildView[];
  characters: OctopathCharacterRecord[];
  bosses: OctopathEnemyRecord[];
}) {
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const [buildsList, setBuildsList] = useState(initialBuilds);
  const [title, setTitle] = useState('');
  const [focusBoss, setFocusBoss] = useState('');
  const [description, setDescription] = useState('');
  const [members, setMembers] = useState<OctopathPartySlot[]>([
    { traveler: characters[0]?.name ?? 'Stia', role: 'Buffer', subSkill: '', notes: '' },
    { traveler: characters[1]?.name ?? 'Phenn', role: 'Tank', subSkill: '', notes: '' },
    { traveler: characters[2]?.name ?? 'Celsus', role: 'Breaker', subSkill: '', notes: '' },
    { traveler: characters[3]?.name ?? 'Alexia', role: 'DPS', subSkill: '', notes: '' },
  ]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function addMemberSlot() {
    if (members.length >= 8) return;
    setMembers((prev) => [
      ...prev,
      { traveler: characters[prev.length]?.name ?? '', role: 'DPS', subSkill: '', notes: '' },
    ]);
  }

  function removeMemberSlot(index: number) {
    if (members.length <= 1) return;
    setMembers((prev) => prev.filter((_, idx) => idx !== index));
  }

  function updateMember(index: number, patch: Partial<OctopathPartySlot>) {
    setMembers((prev) => prev.map((m, idx) => (idx === index ? { ...m, ...patch } : m)));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/octopath-builds', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          focusBoss: focusBoss || undefined,
          description,
          members,
        }),
      });
      const payload = (await res.json()) as { id?: string; error?: string };
      if (!res.ok || !payload.id) {
        setError(payload.error || 'Could not publish party build.');
        return;
      }

      const listRes = await fetch('/api/octopath-builds');
      if (listRes.ok) {
        const listPayload = (await listRes.json()) as { builds?: PublicOctopathBuildView[] };
        if (listPayload.builds) setBuildsList(listPayload.builds);
      }
      setTitle('');
      setFocusBoss('');
      setDescription('');
      router.push(`/octopath/builds/${payload.id}`);
    } catch {
      setError('Network error while publishing build.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      <datalist id="octopath-boss-names">
        {bosses.map((b) => (
          <option key={b.id} value={b.name}>
            {b.type} · Lv.{String(b.level ?? '—')} · Shields {String(b.shields ?? '—')}
          </option>
        ))}
      </datalist>

      <section className="codex-card" aria-label="Publish Octopath party build">
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem' }}>
          Create 1–8 Traveler Party Setup
        </h2>

        {!session?.user ? (
          <div
            style={{
              padding: '0.9rem 1rem',
              borderRadius: '10px',
              background: 'var(--bg-surface-elevated)',
              border: '1px solid var(--border-subtle)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.75rem',
            }}
          >
            <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              Sign in to publish 8-traveler setups and boss weakness notes backed by Neon PostgreSQL.
            </span>
            <Link href="/auth?next=/octopath/builds" className="btn-primary">
              Sign In to Publish
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem' }}>
              <input
                type="text"
                required
                minLength={3}
                maxLength={100}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Build title (e.g. 8-Traveler Break & Nuke Squad)"
                className="search-input"
                style={{ paddingLeft: '0.9rem' }}
                aria-label="Party build title"
              />
              <input
                type="text"
                list="octopath-boss-names"
                maxLength={100}
                value={focusBoss}
                onChange={(e) => setFocusBoss(e.target.value)}
                placeholder="Target Boss / Arena Foe (optional)"
                className="search-input"
                style={{ paddingLeft: '0.9rem' }}
                aria-label="Target boss encounter"
              />
            </div>

            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={1000}
              rows={2}
              placeholder="Turn order, Break windows, front/back row pairing..."
              className="search-input"
              style={{ paddingLeft: '0.9rem', resize: 'vertical', minHeight: '64px' }}
              aria-label="Party strategy description"
            />

            <div className="card-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' }}>
              {members.map((member, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: '0.85rem',
                    borderRadius: '10px',
                    background: 'var(--bg-surface-elevated)',
                    border: '1px solid var(--border-subtle)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.5rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong style={{ color: 'var(--gold)', fontSize: '0.9rem' }}>Slot {idx + 1}</strong>
                    {members.length > 1 && (
                      <button
                        type="button"
                        className="btn-ghost"
                        style={{ padding: '0.15rem 0.45rem', fontSize: '0.75rem' }}
                        onClick={() => removeMemberSlot(idx)}
                      >
                        Remove
                      </button>
                    )}
                  </div>

                  <select
                    className="search-input"
                    style={{ paddingLeft: '0.75rem' }}
                    value={member.traveler}
                    onChange={(e) => updateMember(idx, { traveler: e.target.value })}
                    aria-label={`Slot ${idx + 1} Traveler`}
                  >
                    {characters.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name} ({c.job})
                      </option>
                    ))}
                  </select>

                  <select
                    className="search-input"
                    style={{ paddingLeft: '0.75rem' }}
                    value={member.role}
                    onChange={(e) => updateMember(idx, { role: e.target.value })}
                    aria-label={`Slot ${idx + 1} Role`}
                  >
                    {ROLES.map((r) => (
                      <option key={r} value={r}>
                        Role: {r}
                      </option>
                    ))}
                  </select>

                  <input
                    type="text"
                    value={member.subSkill}
                    onChange={(e) => updateMember(idx, { subSkill: e.target.value })}
                    placeholder="Key Mastery / Sub-Skill..."
                    className="search-input"
                    style={{ paddingLeft: '0.75rem' }}
                    aria-label={`Slot ${idx + 1} Key Mastery`}
                  />

                  <input
                    type="text"
                    value={member.notes ?? ''}
                    onChange={(e) => updateMember(idx, { notes: e.target.value })}
                    placeholder="Row partner / rotation note..."
                    className="search-input"
                    style={{ paddingLeft: '0.75rem' }}
                    aria-label={`Slot ${idx + 1} Notes`}
                  />
                </div>
              ))}
            </div>

            {error && <p style={{ color: 'var(--red)', fontSize: '0.88rem' }}>{error}</p>}

            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.65rem' }}>
              <button
                type="button"
                className="btn-ghost"
                onClick={addMemberSlot}
                disabled={members.length >= 8}
              >
                + Add Traveler Slot ({members.length}/8)
              </button>
              <button type="submit" className="btn-primary" disabled={submitting}>
                {submitting ? 'Publishing...' : 'Publish Octopath Build'}
              </button>
            </div>
          </form>
        )}
      </section>

      <section aria-label="Published Octopath builds">
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.35rem', marginBottom: '1rem' }}>
          Community Party Builds ({buildsList.length})
        </h2>

        {buildsList.length === 0 ? (
          <div className="codex-card">
            <p style={{ color: 'var(--text-muted)' }}>No Octopath builds published yet. Share the first 8-traveler setup!</p>
          </div>
        ) : (
          <div className="card-grid">
            {buildsList.map((b) => (
              <article key={b.id} className="codex-card codex-card-interactive">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                  <div>
                    <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.15rem' }}>
                      <Link href={`/octopath/builds/${b.id}`} style={{ color: 'var(--crystal)' }}>
                        {b.title}
                      </Link>
                    </h3>
                    <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      by <strong>{b.authorName}</strong> · {new Date(b.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <BuildVoteButton
                    buildId={b.id}
                    initialCount={b.upvotesCount}
                    initialVoted={b.viewerVoted}
                  />
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                  <span className="role-badge">{b.members.length} Travelers</span>
                  {b.focusBoss && (
                    <span className="role-badge" style={{ borderColor: 'var(--border-gold)', color: 'var(--gold)', background: 'var(--gold-soft)' }}>
                      Boss: {b.focusBoss}
                    </span>
                  )}
                </div>

                {b.description && (
                  <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>{b.description}</p>
                )}

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                  {b.members.slice(0, 8).map((m, idx) => (
                    <span
                      key={`${m.traveler}-${idx}`}
                      style={{
                        fontSize: '0.76rem',
                        padding: '0.18rem 0.48rem',
                        borderRadius: '6px',
                        background: 'var(--bg-surface-elevated)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <strong>{m.traveler}</strong>{m.role ? ` (${m.role})` : ''}
                    </span>
                  ))}
                </div>

                <Link href={`/octopath/builds/${b.id}`} className="btn-ghost" style={{ marginTop: 'auto', alignSelf: 'flex-start' }}>
                  View Full Squad &amp; Comments →
                </Link>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
