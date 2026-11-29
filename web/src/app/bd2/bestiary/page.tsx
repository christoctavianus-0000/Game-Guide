import type { Metadata } from 'next';
import { BestiaryExplorer } from '@/components/BestiaryExplorer';
import { SiteHeader } from '@/components/SiteHeader';
import { getBd2Enemies } from '@/lib/codex-data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Bestiary — Bravely Default II',
  description: 'All 292 beasts, rare world bosses, and Asterisk boss encounters with HP, weaknesses, drops, and steals.',
};

export default async function Bd2BestiaryPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const [enemies, params] = await Promise.all([getBd2Enemies(), searchParams]);

  return (
    <>
      <SiteHeader active="bd2-bestiary" />
      <main id="main-content" className="site-wrapper">
        <section className="page-hero">
          <img
            src="/assets/bd2/ui/nav-bestiary.svg"
            alt=""
            className="hero-emblem"
            width={56}
            height={56}
            aria-hidden="true"
          />
          <div className="hero-kicker">Bravely Default II // Field Bestiary</div>
          <h1 className="hero-title">Bestiary of Excillant</h1>
          <p className="hero-lead">
            Inspect all {enemies.length} Asterisk bosses, rare monsters, and field encounters with weaknesses, steals, and synced bookmarks.
          </p>
        </section>

        <BestiaryExplorer enemies={enemies} initialQuery={params.q ?? ''} />
      </main>
    </>
  );
}
