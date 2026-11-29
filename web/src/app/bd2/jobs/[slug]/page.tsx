import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BookmarkButton } from '@/components/BookmarkButton';
import { CommentsSection } from '@/components/CommentsSection';
import { SiteHeader } from '@/components/SiteHeader';
import { getBd2AbilitiesByJobId, getBd2JobBySlug, getBd2Jobs } from '@/lib/codex-data';

const WEAPON_LABELS: [string, string][] = [
  ['sword', 'Sword'],
  ['dagger', 'Dagger'],
  ['axe', 'Axe'],
  ['spear', 'Spear'],
  ['bow', 'Bow'],
  ['staff', 'Staff'],
  ['rod', 'Rod'],
  ['shield', 'Shield'],
];

export async function generateStaticParams() {
  const jobs = await getBd2Jobs();
  return jobs.map((job) => ({ slug: job.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const job = await getBd2JobBySlug(slug);
  if (!job) {
    return { title: 'Job Not Found' };
  }
  return {
    title: `${job.name} — Bravely Default II Job`,
    description: `${job.name} (${job.role}, ${job.unlockChapter}) — Asterisk holder: ${job.asteriskHolder}. ${job.description}`,
  };
}

export default async function Bd2JobDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const job = await getBd2JobBySlug(slug);
  if (!job) {
    notFound();
  }

  const abilities = await getBd2AbilitiesByJobId(job.id);
  const jpCurveMap = new Map((job.jpCurve ?? []).map((step) => [Number(step.level), step]));
  const jpToMaster = (job.jpToMaster ?? 7828).toLocaleString();
  const jpToLegend = (job.jpToLegend ?? 12308).toLocaleString();

  return (
    <>
      <SiteHeader active="bd2-jobs" />
      <main id="main-content" className="site-wrapper">
        <div style={{ marginBottom: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
          <Link href="/bd2/jobs" className="btn-ghost">
            ← All 24 Asterisk Jobs
          </Link>
          <BookmarkButton entityId={`bd2:job:${job.id}`} />
        </div>

        <section className="codex-card" style={{ marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '1.1rem' }}>
            <img
              src={`/assets/bd2/jobs/${job.id}.png`}
              alt={`${job.name} crest`}
              width={72}
              height={72}
              style={{ borderRadius: '14px', objectFit: 'contain' }}
            />
            <div style={{ flex: 1, minWidth: '240px' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.6rem', marginBottom: '0.35rem' }}>
                <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(1.6rem, 3vw, 2.2rem)' }}>
                  {job.name}
                </h1>
                {job.jpName && (
                  <span style={{ fontSize: '0.92rem', color: 'var(--text-muted)' }}>
                    {job.jpName}{job.romaji ? ` (${job.romaji})` : ''}
                  </span>
                )}
                <span className="role-badge">{job.role}</span>
              </div>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.96rem', marginBottom: '0.5rem' }}>
                {job.description}
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                <span>
                  Unlock: <strong style={{ color: 'var(--text-primary)' }}>{job.unlockChapter}</strong>
                  {job.unlockLocation ? ` (${job.unlockLocation})` : ''}
                </span>
                <span>
                  Asterisk Holder: <strong style={{ color: 'var(--text-primary)' }}>{job.asteriskHolder}</strong>
                </span>
              </div>
            </div>
          </div>

          {job.specialties && job.specialties.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
              {job.specialties.map((spec, idx) => (
                <span
                  key={spec}
                  style={{
                    fontSize: '0.84rem',
                    padding: '0.3rem 0.7rem',
                    borderRadius: '8px',
                    background: 'var(--gold-soft)',
                    border: '1px solid var(--border-gold)',
                    color: 'var(--gold)',
                  }}
                >
                  Specialty {idx + 1}: <strong>{spec}</strong>
                </span>
              ))}
            </div>
          )}

          <div>
            <h2 style={{ fontFamily: 'var(--font-tech)', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', marginBottom: '0.55rem' }}>
              Equipment Aptitudes
            </h2>
            <div className="aptitude-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))' }}>
              {WEAPON_LABELS.map(([key, label]) => {
                const grade = job.aptitudes?.[key] ?? '—';
                return (
                  <div key={key} className="aptitude-cell">
                    <span>{label}</span>
                    <span className={`grade-pill grade-${grade}`}>{grade}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section aria-label="Job ability progression">
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', marginBottom: '0.85rem' }}>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.35rem' }}>
              Lv. 1–15 Ability Progression ({abilities.length} Abilities)
            </h2>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', fontSize: '0.8rem' }}>
              <span className="stat-pill">Master (Lv. 12): <strong>{jpToMaster} JP</strong></span>
              <span className="stat-pill" style={{ borderColor: 'var(--border-gold)', color: 'var(--gold)' }}>
                Legendary (Lv. 15): <strong>{jpToLegend} JP</strong>
              </span>
            </div>
          </div>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
            Excess JP earned while mastered at Lv. 12 carries over once you clear a Chapter 6 Halls of Tribulation portal to unlock Lv. 13–15.
          </p>

          <div className="table-wrap">
            <table className="codex-table">
              <thead>
                <tr>
                  <th>Lv</th>
                  <th>Ability</th>
                  <th>Type</th>
                  <th>Cost</th>
                  <th>JP Needed</th>
                  <th>Total JP</th>
                  <th>Effect</th>
                </tr>
              </thead>
              <tbody>
                {abilities.map((ab) => {
                  const jpStep = jpCurveMap.get(Number(ab.level));
                  return (
                    <tr key={ab.id} id={`ability-${ab.id}`}>
                      <td style={{ fontFamily: 'var(--font-tech)', fontWeight: 700, whiteSpace: 'nowrap' }}>
                        Lv. {ab.level}
                        {jpStep?.milestone && (
                          <span
                            style={{
                              display: 'block',
                              fontSize: '0.68rem',
                              fontWeight: 500,
                              color: ab.level >= 12 ? 'var(--gold)' : 'var(--crystal)',
                            }}
                          >
                            {jpStep.milestone}
                          </span>
                        )}
                      </td>
                      <td style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>{ab.name}</td>
                      <td>
                        <span
                          className="role-badge"
                          style={
                            ab.type === 'Support'
                              ? { borderColor: 'var(--border-gold)', color: 'var(--gold)', background: 'var(--gold-soft)' }
                              : undefined
                          }
                        >
                          {ab.type}
                        </span>
                      </td>
                      <td style={{ whiteSpace: 'nowrap', color: 'var(--text-muted)' }}>{ab.cost || 'Free'}</td>
                      <td style={{ whiteSpace: 'nowrap', fontFamily: 'var(--font-mono)', fontSize: '0.84rem', color: 'var(--gold)' }}>
                        {jpStep ? jpStep.jpRequired.toLocaleString() : '—'}
                      </td>
                      <td style={{ whiteSpace: 'nowrap', fontFamily: 'var(--font-mono)', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                        {jpStep ? jpStep.cumulativeJp.toLocaleString() : '—'}
                      </td>
                      <td style={{ color: 'var(--text-secondary)' }}>{ab.effect || ab.description || '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <CommentsSection targetType="entity" targetId={`bd2:job:${job.id}`} heading={`Strategy Notes on ${job.name}`} />
      </main>
    </>
  );
}
