import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BookmarkButton } from '@/components/BookmarkButton';
import { CommentsSection } from '@/components/CommentsSection';
import { SiteHeader } from '@/components/SiteHeader';
import { getOctopathCharacterBySlug, getOctopathCharacters } from '@/lib/octopath-data';

export async function generateStaticParams() {
  const chars = await getOctopathCharacters();
  return chars.map((c) => ({ slug: c.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const traveler = await getOctopathCharacterBySlug(slug);
  if (!traveler) return { title: 'Traveler Not Found' };
  return {
    title: `${traveler.name} (${traveler.job}) — Octopath Traveler 0`,
    description: `${traveler.name} — ${traveler.job} (${traveler.weapons}). ${traveler.unlock ?? ''}`,
  };
}

export default async function OctopathCharacterDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const traveler = await getOctopathCharacterBySlug(slug);
  if (!traveler) notFound();

  return (
    <>
      <SiteHeader active="octopath-characters" />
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
          <Link href="/octopath/characters" className="btn-ghost">
            ← All 35 Travelers
          </Link>
          <BookmarkButton entityId={`octopath:character:${traveler.id}`} />
        </div>

        <section className="codex-card" style={{ marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.25rem', alignItems: 'center' }}>
            <img
              src={traveler.portraitPath}
              alt={`${traveler.name} portrait`}
              width={96}
              height={96}
              style={{
                width: '96px',
                height: '96px',
                borderRadius: '14px',
                objectFit: 'cover',
                border: '1px solid var(--border-card)',
                background: 'var(--bg-abyss)',
              }}
            />

            <div style={{ flex: 1, minWidth: '240px' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.6rem', marginBottom: '0.3rem' }}>
                <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(1.6rem, 3vw, 2.2rem)' }}>
                  {traveler.name}
                </h1>
                <span className="role-badge">{traveler.job}</span>
                {traveler.title && traveler.title !== traveler.job && (
                  <span style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>· {traveler.title}</span>
                )}
              </div>

              <p style={{ fontSize: '0.92rem', color: 'var(--text-secondary)', marginBottom: '0.45rem' }}>
                {traveler.unlock || 'Recruitable traveler in Octopath Traveler 0.'}
              </p>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                <span>
                  Weapons: <strong style={{ color: 'var(--text-primary)' }}>{traveler.weapons || '—'}</strong>
                </span>
                {traveler.jobIconPath && (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                    <img src={traveler.jobIconPath} alt="" width={18} height={18} />
                    <span>{traveler.job}</span>
                  </span>
                )}
              </div>
            </div>

            <img
              src={traveler.spritePath}
              alt={`${traveler.name} sprite`}
              width={64}
              height={72}
              style={{ imageRendering: 'pixelated', objectFit: 'contain' }}
            />
          </div>

          {traveler.artworkPath && (
            <div style={{ marginTop: '0.5rem' }}>
              <img
                src={traveler.artworkPath}
                alt={`${traveler.name} key artwork`}
                width={320}
                height={320}
                style={{
                  maxWidth: '240px',
                  width: '100%',
                  height: 'auto',
                  borderRadius: '12px',
                  border: '1px solid var(--border-subtle)',
                }}
              />
            </div>
          )}

          {traveler.amity && traveler.amity.length > 0 && (
            <div>
              <h2 style={{ fontFamily: 'var(--font-tech)', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', marginBottom: '0.45rem' }}>
                Amity Perks
              </h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                {traveler.amity.map((perk) => (
                  <div key={perk}>• {perk}</div>
                ))}
              </div>
            </div>
          )}
        </section>

        <section aria-label="Traveler skills">
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.35rem', marginBottom: '0.85rem' }}>
            Battle &amp; Support Skills ({traveler.skills.length})
          </h2>

          <div className="table-wrap">
            <table className="codex-table">
              <thead>
                <tr>
                  <th>Skill</th>
                  <th>Type</th>
                  <th>SP</th>
                  <th>Effect</th>
                  <th>Unlock / Notes</th>
                </tr>
              </thead>
              <tbody>
                {traveler.skills.map((sk) => (
                  <tr key={`${sk.name}-${sk.type}`}>
                    <td style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>
                      <Link
                        href={`/octopath/skills?q=${encodeURIComponent(sk.name)}`}
                        style={{ color: 'var(--crystal)' }}
                      >
                        {sk.name} →
                      </Link>
                    </td>
                    <td>
                      <span
                        className="role-badge"
                        style={
                          sk.type === 'Passive' || sk.type === 'Support'
                            ? { borderColor: 'var(--border-gold)', color: 'var(--gold)', background: 'var(--gold-soft)' }
                            : undefined
                        }
                      >
                        {sk.type}
                      </span>
                    </td>
                    <td style={{ whiteSpace: 'nowrap', color: 'var(--text-muted)' }}>
                      {sk.cost && sk.cost !== '0.0' ? sk.cost.replace(/\.0$/, '') : '—'}
                    </td>
                    <td style={{ color: 'var(--text-secondary)' }}>{sk.description || '—'}</td>
                    <td style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                      {sk.other || (sk.unmasterable ? 'Signature (Unmasterable)' : '—')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <CommentsSection
          targetType="entity"
          targetId={`octopath:character:${traveler.id}`}
          heading={`Strategy Notes on ${traveler.name}`}
        />
      </main>
    </>
  );
}
