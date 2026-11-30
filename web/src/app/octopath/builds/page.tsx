import type { Metadata } from 'next';
import { SiteHeader } from '@/components/SiteHeader';
import { OctopathBuildsHub } from '@/components/octopath/OctopathBuildsHub';
import {
  getOctopathCharacters,
  getOctopathEnemies,
  getPublicOctopathBuilds,
} from '@/lib/octopath-data';
import { getServerSession } from '@/lib/session';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Community Party Builds — Octopath Traveler 0',
  description: 'Share, upvote, and discuss 1–8 traveler party comps and boss notes in Octopath Traveler 0.',
};

export default async function OctopathBuildsPage() {
  const session = await getServerSession();
  const [builds, characters, enemies] = await Promise.all([
    getPublicOctopathBuilds(session?.user?.id ?? null),
    getOctopathCharacters(),
    getOctopathEnemies(),
  ]);

  const bosses = enemies.filter((e) => ['Boss', 'Elite', 'Arena', 'Rare'].includes(e.type));

  return (
    <>
      <SiteHeader active="octopath-builds" />
      <main id="main-content" className="site-wrapper">
        <section className="page-hero">
          <img
            src="/assets/octopath/ui/cat-boss.svg"
            alt=""
            className="hero-emblem"
            width={56}
            height={56}
            aria-hidden="true"
          />
          <div className="hero-kicker">Octopath Traveler 0 // Community Strategy</div>
          <h1 className="hero-title">8-Traveler Party Builds &amp; Boss Notes</h1>
          <p className="hero-lead">
            Design and upvote 1–8 traveler formations tailored for Orsterra Boss, Elite, and Arena encounters.
          </p>
        </section>

        <OctopathBuildsHub initialBuilds={builds} characters={characters} bosses={bosses} />
      </main>
    </>
  );
}
