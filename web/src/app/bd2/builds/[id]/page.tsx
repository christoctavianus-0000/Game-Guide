import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BuildVoteButton } from '@/components/BuildVoteButton';
import { CommentsSection } from '@/components/CommentsSection';
import { SiteHeader } from '@/components/SiteHeader';
import { getBd2BuildById } from '@/lib/codex-data';
import { getServerSession } from '@/lib/session';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const build = await getBd2BuildById(id, null);
  if (!build) {
    return { title: 'Build Not Found' };
  }
  return {
    title: `${build.title} — BD2 Party Build`,
    description: build.description || `4-character Bravely Default II party build by ${build.authorName}.`,
  };
}

export default async function Bd2BuildDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, session] = await Promise.all([params, getServerSession()]);
  const build = await getBd2BuildById(id, session?.user?.id ?? null);
  if (!build) {
    notFound();
  }

  return (
    <>
      <SiteHeader active="bd2-builds" />
      <main id="main-content" className="site-wrapper">
        <div style={{ marginBottom: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
          <Link href="/bd2/builds" className="btn-ghost">
            ← All Party Builds
          </Link>
          <BuildVoteButton
            buildId={build.id}
            initialCount={build.upvotesCount}
            initialVoted={build.viewerVoted}
          />
        </div>

        <section className="codex-card" style={{ marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
            <div>
              <span className="role-badge">4-Character Party Build</span>
              <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(1.5rem, 3vw, 2.1rem)', marginTop: '0.45rem' }}>
                {build.title}
              </h1>
              <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                Published by <strong style={{ color: 'var(--crystal)' }}>{build.authorName}</strong> · {new Date(build.createdAt).toLocaleDateString()}
              </p>
            </div>
          </div>

          {build.description && (
            <p style={{ color: 'var(--text-secondary)', whiteSpace: 'pre-wrap' }}>{build.description}</p>
          )}
        </section>

        <section className="card-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))' }} aria-label="Party lineup">
          {build.members.map((member) => (
            <article key={member.character} className="codex-card">
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem', color: 'var(--gold)' }}>
                {member.character}
              </h2>
              <div style={{ fontSize: '0.9rem', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>Main Job: </span>
                  <strong>{member.mainJob}</strong>
                </div>
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>Sub Job: </span>
                  <strong>{member.subJob}</strong>
                </div>
              </div>

              {member.passives.length > 0 && (
                <div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.35rem' }}>
                    Support Passives
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                    {member.passives.map((p) => (
                      <span key={p} className="role-badge" style={{ textTransform: 'none' }}>
                        {p}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {member.notes && (
                <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: 'auto' }}>
                  {member.notes}
                </p>
              )}
            </article>
          ))}
        </section>

        <CommentsSection targetType="build" targetId={build.id} heading="Build Discussion" />
      </main>
    </>
  );
}
