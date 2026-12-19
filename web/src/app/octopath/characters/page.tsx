import type { Metadata } from 'next';
import { SiteHeader } from '@/components/SiteHeader';
import { OctopathCharactersExplorer } from '@/components/octopath/OctopathCharactersExplorer';
import { getOctopathCharacters, getOctopathJobs } from '@/lib/octopath-data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Travelers & Jobs — Octopath Traveler 0',
  description: 'All 35 playable travelers and 8 protagonist base jobs in Octopath Traveler 0 with portraits, sprites, weapons, and skills.',
};

export default async function OctopathCharactersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const [characters, jobs, params] = await Promise.all([
    getOctopathCharacters(),
    getOctopathJobs(),
    searchParams,
  ]);

  return (
    <>
      <SiteHeader active="octopath-characters" />
      <main id="main-content" className="site-wrapper">
        <section className="page-hero">
          <img
            src="/assets/octopath/ui/nav-characters.svg"
            alt=""
            className="hero-emblem"
            width={56}
            height={56}
            aria-hidden="true"
          />
          <div className="hero-kicker">Octopath Traveler 0 // Party Roster</div>
          <h1 className="hero-title">Travelers &amp; Protagonist Jobs</h1>
          <p className="hero-lead">
            Inspect all {characters.length} playable travelers and {jobs.length} classic protagonist jobs with weapons, recruitment notes, and skill kits.
          </p>
        </section>

        <OctopathCharactersExplorer characters={characters} jobs={jobs} initialQuery={params.q ?? ''} />
      </main>
    </>
  );
}
