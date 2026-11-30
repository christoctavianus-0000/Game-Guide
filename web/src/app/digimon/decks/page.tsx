import type { Metadata } from 'next';
import { SiteHeader } from '@/components/SiteHeader';
import { DigimonDecksHub } from '@/components/digimon/DigimonDecksHub';
import { getDigimonCards, getPublicDigimonDecks } from '@/lib/digimon-data';
import { getServerSession } from '@/lib/session';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Community 30-Card Decks — Digimon Digital Card Battle',
  description:
    'Build, publish, upvote, and share 30-card Digimon Digital Card Battle decks with Neon sync and OAuth comments.',
};

export default async function DigimonDecksPage() {
  const session = await getServerSession();
  const [decks, cards] = await Promise.all([
    getPublicDigimonDecks(session?.user?.id ?? null),
    getDigimonCards(),
  ]);

  return (
    <>
      <SiteHeader active="digimon-decks" />
      <main id="main-content" className="site-wrapper">
        <section className="page-hero">
          <img
            src="/assets/digimon/ui/spec-partner.svg"
            alt=""
            className="hero-emblem"
            width={56}
            height={56}
            aria-hidden="true"
          />
          <div className="hero-kicker">Digimon Card Battle // Community Decks</div>
          <h1 className="hero-title">30-Card Battle Decks &amp; Combos</h1>
          <p className="hero-lead">
            Build official 30-card decks (up to 4 copies per card) or combo drafts with live curve breakdowns, upvotes, and strategy threads.
          </p>
        </section>

        <DigimonDecksHub initialDecks={decks} cards={cards} />
      </main>
    </>
  );
}
