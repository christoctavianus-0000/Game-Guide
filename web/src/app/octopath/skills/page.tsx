import type { Metadata } from 'next';
import { SiteHeader } from '@/components/SiteHeader';
import { OctopathSkillsExplorer } from '@/components/octopath/OctopathSkillsExplorer';
import { getOctopathSkills } from '@/lib/octopath-data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Skills Codex — Octopath Traveler 0',
  description: 'All 760 Physical, Elemental, Support, and Passive skills in Octopath Traveler 0 with SP cost, boost ratios, and ailments.',
};

export default async function OctopathSkillsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const [skills, params] = await Promise.all([getOctopathSkills(), searchParams]);

  return (
    <>
      <SiteHeader active="octopath-skills" />
      <main id="main-content" className="site-wrapper">
        <section className="page-hero">
          <img
            src="/assets/octopath/ui/nav-skills.svg"
            alt=""
            className="hero-emblem"
            width={56}
            height={56}
            aria-hidden="true"
          />
          <div className="hero-kicker">Octopath Traveler 0 // Battle &amp; Support Arts</div>
          <h1 className="hero-title">Master Skills Codex</h1>
          <p className="hero-lead">
            Filter all {skills.length} Physical, Elemental, Support, and Passive skills with SP costs, boost ratios, hit counts, and bookmarks.
          </p>
        </section>

        <OctopathSkillsExplorer skills={skills} initialQuery={params.q ?? ''} />
      </main>
    </>
  );
}
