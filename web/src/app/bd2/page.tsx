import Link from 'next/link';
import { Bd2QuickSearch } from '@/components/Bd2QuickSearch';
import { SiteHeader } from '@/components/SiteHeader';
import { getBd2Stats } from '@/lib/codex-data';

export const dynamic = 'force-dynamic';

export default async function Bd2HubPage() {
  const stats = await getBd2Stats();

  const sections = [
    {
      title: 'Asterisk Jobs Codex',
      count: `${stats.jobs} Jobs`,
      href: '/bd2/jobs',
      status: 'Live · SEO Routes + Lv.1–15',
      description: 'Browse all 24 Asterisk holders, S–E weapon grades, dual specialties, and complete job progression.',
      icon: '/assets/bd2/ui/nav-jobs.svg',
    },
    {
      title: 'Abilities & Passives',
      count: `${stats.abilities} Skills`,
      href: '/bd2/abilities',
      status: 'Live · Job, Type & Sort Filters',
      description: 'Complete Command & Passive Support ability database filterable by job, cost, and effect.',
      icon: '/assets/bd2/ui/nav-abilities.svg',
    },
    {
      title: 'Equipment & Armory',
      count: `${stats.equipment} Items`,
      href: '/bd2/equipment',
      status: 'Live · 5 Categories + Weapon Subtypes',
      description: 'Weapons, shields, headwear, armor, and accessories with stats, weights, and acquisition sources.',
      icon: '/assets/bd2/ui/nav-equipment.svg',
    },
    {
      title: 'Bestiary of Excillant',
      count: `${stats.enemies} Enemies`,
      href: '/bd2/bestiary',
      status: 'Live · Spoiler Toggle + Bookmarks',
      description: 'Asterisk bosses, rare world bosses, and regular monsters with weaknesses, drops, and steals.',
      icon: '/assets/bd2/ui/nav-bestiary.svg',
    },
    {
      title: 'Side Quests Journal',
      count: `${stats.quests} Quests`,
      href: '/bd2/quests',
      status: 'Live · Cloud Completion Sync',
      description: 'Track Prologue through Chapter 6 subquests with Neon cloud completion sync across devices.',
      icon: '/assets/bd2/ui/nav-quests.svg',
    },
    {
      title: 'Town Shops & Markets',
      count: `${stats.shops} Towns`,
      href: '/bd2/shops',
      status: 'Live · Town & Category Filters',
      description: 'Browse 7 town inventories, prices in pg, and direct links to the Equipment Armory.',
      icon: '/assets/bd2/ui/nav-shops.svg',
    },
    {
      title: "B 'n' D Card Codex",
      count: `${stats.bndCards} Cards`,
      href: '/bd2/bnd',
      status: 'Live · Official Card Art',
      description: 'Monster, Job, and Character cards with official artwork, star tiers, and card effects.',
      icon: '/assets/bd2/ui/nav-bnd.svg',
    },
    {
      title: 'Community Party Builds',
      count: '4-Member Parties',
      href: '/bd2/builds',
      status: 'Live · Share, Upvote & Comment',
      description: 'Build & publish 4-character Seth/Gloria/Elvis/Adelle setups with upvotes and comments.',
      icon: '/assets/bd2/ui/bd2-crest.svg',
    },
  ];

  return (
    <>
      <SiteHeader active="bd2" />
      <main id="main-content" className="site-wrapper">
        <section className="page-hero">
          <img
            src="/assets/bd2/ui/bd2-crest.svg"
            alt=""
            className="hero-emblem"
            width={56}
            height={56}
            aria-hidden="true"
          />
          <div className="hero-kicker">Bravely Default II // Full-Stack Pilot</div>
          <h1 className="hero-title">Excillant Grand Codex</h1>
          <p className="hero-lead">
            All 7 BD2 codexes + 4-character Party Builds powered by <strong>{stats.source}</strong> with global search and cross-device sync.
          </p>
        </section>

        <Bd2QuickSearch />

        <section className="card-grid" aria-label="Bravely Default II codex sections">
          {sections.map((section) => (
            <Link key={section.title} href={section.href} className="codex-card codex-card-interactive">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <img src={section.icon} alt="" width={28} height={28} aria-hidden="true" />
                <span className="role-badge">{section.count}</span>
              </div>
              <div>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.15rem', marginBottom: '0.3rem' }}>
                  {section.title}
                </h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem' }}>{section.description}</p>
              </div>
              <div style={{ marginTop: 'auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{section.status}</span>
                <span className="btn-primary">Open →</span>
              </div>
            </Link>
          ))}
        </section>
      </main>
    </>
  );
}
