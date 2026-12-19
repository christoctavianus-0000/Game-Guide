import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BookmarkButton } from '@/components/BookmarkButton';
import { CommentsSection } from '@/components/CommentsSection';
import { SiteHeader } from '@/components/SiteHeader';
import { AttackText } from '@/components/digimon/AttackText';
import { getDigimonCardBySlug, getDigimonCards, getDigimonFusionData } from '@/lib/digimon-data';
import { findCombinations } from '@/lib/digimon-fusion';

export async function generateStaticParams() {
  const cards = await getDigimonCards();
  return cards.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const card = await getDigimonCardBySlug(slug);
  if (!card) return { title: 'Card Not Found' };
  return {
    title: `#${card.no} ${card.name} — Digimon Card Battle`,
    description: `${card.name} (${card.specialty}, Lv.${card.level}) — Mat ${card.materialValue} / Res ${card.resultValue}. ${card.support || card.effect || ''}`,
  };
}

export default async function DigimonCardDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [card, allCards, fusionData] = await Promise.all([
    getDigimonCardBySlug(slug),
    getDigimonCards(),
    getDigimonFusionData(),
  ]);

  if (!card) notFound();

  const combos = findCombinations(card, allCards, fusionData);
  const displayCombos = combos.slice(0, 40);

  return (
    <>
      <SiteHeader active="digimon-cards" />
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
          <Link href="/digimon/cards" className="btn-ghost">
            ← All 301 Cards
          </Link>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <Link
              href={`/digimon/fusion?card=${encodeURIComponent(card.name)}`}
              className="btn-primary"
            >
              Open in Fusion Lab →
            </Link>
            <BookmarkButton entityId={`digimon:card:${card.slug}`} />
          </div>
        </div>

        <section className="codex-card" style={{ marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.25rem', alignItems: 'flex-start' }}>
            {card.imagePath && (
              <img
                src={card.imagePath}
                alt={`${card.name} card art`}
                width={150}
                height={186}
                style={{
                  width: '150px',
                  height: '186px',
                  objectFit: 'cover',
                  borderRadius: '12px',
                  border: '1px solid var(--border-card)',
                }}
              />
            )}

            <div style={{ flex: 1, minWidth: '240px', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.55rem' }}>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                  #{card.no}
                </span>
                <span className="role-badge">Lv. {card.level}</span>
                <span className={`spec-badge spec-${card.specialty.toLowerCase()}`}>{card.specialty}</span>
              </div>

              <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(1.6rem, 3vw, 2.2rem)' }}>
                {card.name}
              </h1>

              <div className="aptitude-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))' }}>
                {card.specialty !== 'Option' && (
                  <>
                    <div className="aptitude-cell">
                      <span>HP</span>
                      <strong>{card.hp || '—'}</strong>
                    </div>
                    <div className="aptitude-cell">
                      <span>DP</span>
                      <strong>{card.dp || '—'}</strong>
                    </div>
                    <div className="aptitude-cell">
                      <span>+P</span>
                      <strong>{card.plusP || '—'}</strong>
                    </div>
                  </>
                )}
                <div className="aptitude-cell">
                  <span>Material Val</span>
                  <strong style={{ color: 'var(--gold)' }}>{String(card.materialValue)}</strong>
                </div>
                <div className="aptitude-cell">
                  <span>Result Val</span>
                  <strong style={{ color: 'var(--crystal)' }}>{String(card.resultValue)}</strong>
                </div>
              </div>

              {card.specialty !== 'Option' ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', fontSize: '0.92rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                    <img src="/assets/digimon/ui/circle.svg" alt="Circle" width={15} height={15} className="attack-inline-icon" />
                    <strong style={{ color: 'var(--text-muted)' }}>Circle: </strong>
                    <AttackText text={card.circle} />
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                    <img src="/assets/digimon/ui/triangle.svg" alt="Triangle" width={15} height={15} className="attack-inline-icon" />
                    <strong style={{ color: 'var(--text-muted)' }}>Triangle: </strong>
                    <AttackText text={card.triangle} />
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                    <img src="/assets/digimon/ui/x.svg" alt="X Attack" width={15} height={15} className="attack-inline-icon" />
                    <strong style={{ color: 'var(--text-muted)' }}>X Attack: </strong>
                    <AttackText text={card.x} />
                  </div>
                  {card.support && (
                    <div style={{ color: 'var(--crystal)' }}>
                      <strong>Support: </strong>
                      <AttackText text={card.support} />
                    </div>
                  )}
                </div>
              ) : (
                <div style={{ fontSize: '0.95rem', color: 'var(--text-secondary)' }}>
                  <strong style={{ color: 'var(--crystal)' }}>Option Effect: </strong>
                  <AttackText text={card.effect || card.support} />
                </div>
              )}
            </div>
          </div>
        </section>

        <section aria-label="Fusion recipes producing this card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.85rem' }}>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem' }}>
              Fusion Recipes Producing {card.name} ({combos.length})
            </h2>
            {combos.length > 40 && (
              <Link href={`/digimon/fusion?card=${encodeURIComponent(card.name)}`} className="btn-ghost">
                View all {combos.length} in Fusion Lab →
              </Link>
            )}
          </div>

          {displayCombos.length === 0 ? (
            <div className="codex-card">
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                This card cannot be produced via standard or special fusion (non-fusable / Result Value &quot;{String(card.resultValue)}&quot;).
              </p>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="codex-table">
                <thead>
                  <tr>
                    <th>Card 1</th>
                    <th>Specialty</th>
                    <th>Mat 1</th>
                    <th>Card 2</th>
                    <th>Specialty</th>
                    <th>Mat 2</th>
                    <th>Sum</th>
                    <th>Rule</th>
                  </tr>
                </thead>
                <tbody>
                  {displayCombos.map((c) => (
                    <tr key={`${c.card1.slug}-${c.card2.slug}-${c.type}`}>
                      <td>
                        <Link href={`/digimon/cards/${c.card1.slug}`} style={{ color: 'var(--crystal)', fontWeight: 600 }}>
                          {c.card1.name}
                        </Link>
                      </td>
                      <td>
                        <span className={`spec-badge spec-${c.card1.specialty.toLowerCase()}`}>
                          {c.card1.specialty}
                        </span>
                      </td>
                      <td>{String(c.card1.materialValue)}</td>
                      <td>
                        <Link href={`/digimon/cards/${c.card2.slug}`} style={{ color: 'var(--crystal)', fontWeight: 600 }}>
                          {c.card2.name}
                        </Link>
                      </td>
                      <td>
                        <span className={`spec-badge spec-${c.card2.specialty.toLowerCase()}`}>
                          {c.card2.specialty}
                        </span>
                      </td>
                      <td>{String(c.card2.materialValue)}</td>
                      <td>{c.sum ?? '—'}</td>
                      <td>
                        <span
                          className="role-badge"
                          style={
                            c.type === 'special'
                              ? { borderColor: 'var(--border-gold)', color: 'var(--gold)', background: 'var(--gold-soft)' }
                              : undefined
                          }
                        >
                          {c.type}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <CommentsSection
          targetType="entity"
          targetId={`digimon:card:${card.slug}`}
          heading={`Strategy Notes on ${card.name}`}
        />
      </main>
    </>
  );
}
