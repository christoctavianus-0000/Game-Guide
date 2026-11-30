import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BuildVoteButton } from '@/components/BuildVoteButton';
import { CommentsSection } from '@/components/CommentsSection';
import { SiteHeader } from '@/components/SiteHeader';
import { getOctopathBuildById, getOctopathCharacters } from '@/lib/octopath-data';
import { getServerSession } from '@/lib/session';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const build = await getOctopathBuildById(id, null);
  if (!build) return { title: 'Build Not Found' };
  return {
    title: `${build.title} — Octopath Party Build`,
    description:
      build.description || `${build.members.length}-traveler Octopath Traveler 0 party setup by ${build.authorName}.`,
  };
}

export default async function OctopathBuildDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, session, characters] = await Promise.all([
    params,
    getServerSession(),
    getOctopathCharacters(),
  ]);
  const build = await getOctopathBuildById(id, session?.user?.id ?? null);
  if (!build) notFound();

  const charByName = new Map(characters.map((c) => [c.name.toLowerCase(), c]));

  return (
    <>
      <SiteHeader active="octopath-builds" />
      <main id="main-content" className="site-wrapper">
        <div
          style={{
            marginBottom: '1.25rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.75rem',
          }}
        >
          <Link href="/octopath/builds" className="btn-ghost">
            ← All Octopath Builds
          </Link>
          <BuildVoteButton
            buildId={build.id}
            initialCount={build.upvotesCount}
            initialVoted={build.viewerVoted}
          />
        </div>

        <section className="codex-card" style={{ marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
            <span className="role-badge">{build.members.length}-Traveler Party</span>
            {build.focusBoss && (
              <Link
                href={`/octopath/enemies?q=${encodeURIComponent(build.focusBoss)}`}
                className="role-badge"
                style={{ borderColor: 'var(--border-gold)', color: 'var(--gold)', background: 'var(--gold-soft)' }}
              >
                Target: {build.focusBoss} →
              </Link>
            )}
          </div>

          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(1.5rem, 3vw, 2.1rem)' }}>
            {build.title}
          </h1>

          <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
            Published by <strong style={{ color: 'var(--crystal)' }}>{build.authorName}</strong> ·{' '}
            {new Date(build.createdAt).toLocaleDateString()}
          </p>

          {build.description && (
            <p style={{ color: 'var(--text-secondary)', whiteSpace: 'pre-wrap' }}>{build.description}</p>
          )}
        </section>

        <section className="card-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))' }} aria-label="Traveler lineup">
          {build.members.map((m, idx) => {
            const matched = charByName.get(m.traveler.toLowerCase());
            return (
              <article key={`${m.traveler}-${idx}`} className="codex-card">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  {matched && (
                    <img
                      src={matched.portraitPath}
                      alt={matched.name}
                      width={48}
                      height={48}
                      style={{ width: '48px', height: '48px', borderRadius: '8px', objectFit: 'cover' }}
                    />
                  )}
                  <div>
                    <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.12rem', color: 'var(--gold)' }}>
                      {matched ? (
                        <Link href={`/octopath/characters/${matched.id}`}>{m.traveler}</Link>
                      ) : (
                        m.traveler
                      )}
                    </h2>
                    {m.role && <span className="role-badge">{m.role}</span>}
                  </div>
                </div>

                {m.subSkill && (
                  <div style={{ fontSize: '0.86rem' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Key Mastery: </span>
                    <strong>{m.subSkill}</strong>
                  </div>
                )}

                {m.notes && (
                  <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: 'auto' }}>
                    {m.notes}
                  </p>
                )}
              </article>
            );
          })}
        </section>

        <CommentsSection targetType="build" targetId={build.id} heading="Party Build Discussion" />
      </main>
    </>
  );
}
