import type { Metadata } from 'next';
import Link from 'next/link';
import { SiteHeader } from '@/components/SiteHeader';
import { OctopathQuickSearch } from '@/components/octopath/OctopathQuickSearch';
import { getOctopathStats } from '@/lib/octopath-data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Octopath Traveler 0 Codex Hub',
  description:
    'Travelers & Jobs, 760 Skills, 610 Equipment, 760 Enemies, 22 Town Shops, 741 NPCs with Shop-Equipment-NPC cross-links & Party Builds.',
};

export default async function OctopathHubPage() {
  const stats = await getOctopathStats();

  const sections = [
    {
      href: '/octopath/characters',
      icon: '/assets/octopath/ui/nav-characters.svg',
      badge: `${stats.characters} Travelers`,
      title: 'Travelers & Jobs',
      desc: 'All 35 playable travelers with portraits, sprites, unlock conditions, battle skills, and 8 protagonist base jobs.',
    },
    {
      href: '/octopath/skills',
      icon: '/assets/octopath/ui/nav-skills.svg',
      badge: `${stats.skills} Skills`,
      title: 'Skills Codex',
      desc: 'Physical, Elemental, Support, and Passive skills with SP costs, turn durations, boost ratios, and ailments.',
    },
    {
      href: '/octopath/equipment',
      icon: '/assets/octopath/ui/nav-equipment.svg',
      badge: `${stats.equipment} Items`,
      title: 'Equipment Armory',
      desc: 'Weapons, headgear, armor, shields, and accessories with stat sorting plus live Town Shop & NPC drop cross-links.',
    },
    {
      href: '/octopath/enemies',
      icon: '/assets/octopath/ui/nav-enemies.svg',
      badge: `${stats.enemies} Foes`,
      title: 'Bestiary',
      desc: 'Regular monsters, Bosses, Elites, Rare foes, and Arena challengers with Shield counts, weaknesses, steals, and drops.',
    },
    {
      href: '/octopath/shops',
      icon: '/assets/octopath/ui/nav-shops.svg',
      badge: `${stats.shops} Shops`,
      title: 'Town Shops',
      desc: '21 regional markets plus the Wishvale Trading Post with prices, rarity tags, and direct Equipment & NPC cross-links.',
    },
    {
      href: '/octopath/npcs',
      icon: '/assets/octopath/ui/nav-npcs.svg',
      badge: `${stats.npcs} NPCs`,
      title: 'Townspeople / NPCs',
      desc: 'Fame, Power, and Wealth NPCs with Inquire perks, Invite facilities, Helper Skills, and clickable item cross-links.',
    },
    {
      href: '/octopath/builds',
      icon: '/assets/octopath/ui/cat-boss.svg',
      badge: 'Community',
      title: '8-Traveler Builds & Boss Notes',
      desc: 'Publish and upvote 1–8 traveler party comps tailored for Boss, Elite, and Arena encounters with OAuth discussions.',
    },
  ];

  return (
    <>
      <SiteHeader active="octopath" />
      <main id="main-content" className="site-wrapper">
        <section className="page-hero">
          <img
            src="/assets/octopath/ui/octopath-crest.svg"
            alt=""
            className="hero-emblem"
            width={56}
            height={56}
            aria-hidden="true"
          />
          <div className="hero-kicker">Octopath Traveler 0 // HD-2D Archive</div>
          <h1 className="hero-title">Chronicle of Orsterra &amp; Wishvale</h1>
          <p className="hero-lead">
            Full 6-codex archive powered by Neon PostgreSQL with server-side search, Shop ↔ Equipment ↔ NPC cross-links, synced bookmarks, and community party builds.
          </p>

          <div className="stats-bar">
            <span className="stat-chip">Travelers: <strong>{stats.characters}</strong></span>
            <span className="stat-chip">Skills: <strong>{stats.skills}</strong></span>
            <span className="stat-chip">Equipment: <strong>{stats.equipment}</strong></span>
            <span className="stat-chip">Enemies: <strong>{stats.enemies}</strong></span>
            <span className="stat-chip">Shops: <strong>{stats.shops}</strong></span>
            <span className="stat-chip">NPCs: <strong>{stats.npcs}</strong></span>
          </div>
        </section>

        <OctopathQuickSearch />

        <section className="card-grid" aria-label="Octopath Traveler 0 codex sections">
          {sections.map((s) => (
            <Link key={s.href} href={s.href} className="codex-card codex-card-interactive">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <img src={s.icon} alt="" width={34} height={34} aria-hidden="true" />
                <span className="role-badge">{s.badge}</span>
              </div>
              <div>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.22rem', marginBottom: '0.3rem' }}>
                  {s.title}
                </h2>
                <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>{s.desc}</p>
              </div>
            </Link>
          ))}
        </section>
      </main>
    </>
  );
}
