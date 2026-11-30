import Link from 'next/link';
import { ThemeToggle } from './ThemeToggle';
import { UserMenu } from './UserMenu';

export type NavSectionKey =
  | 'home'
  | 'bd2'
  | 'bd2-jobs'
  | 'bd2-abilities'
  | 'bd2-equipment'
  | 'bd2-bestiary'
  | 'bd2-quests'
  | 'bd2-shops'
  | 'bd2-bnd'
  | 'bd2-builds'
  | 'digimon'
  | 'digimon-cards'
  | 'digimon-fusion'
  | 'digimon-decks'
  | 'octopath'
  | 'octopath-characters'
  | 'octopath-skills'
  | 'octopath-equipment'
  | 'octopath-enemies'
  | 'octopath-shops'
  | 'octopath-npcs'
  | 'octopath-builds';

const BD2_NAV_ITEMS: { key: NavSectionKey; href: string; label: string }[] = [
  { key: 'bd2', href: '/bd2', label: 'BD2 Hub' },
  { key: 'bd2-jobs', href: '/bd2/jobs', label: 'Jobs' },
  { key: 'bd2-abilities', href: '/bd2/abilities', label: 'Abilities' },
  { key: 'bd2-equipment', href: '/bd2/equipment', label: 'Gear' },
  { key: 'bd2-bestiary', href: '/bd2/bestiary', label: 'Bestiary' },
  { key: 'bd2-quests', href: '/bd2/quests', label: 'Quests' },
  { key: 'bd2-shops', href: '/bd2/shops', label: 'Shops' },
  { key: 'bd2-bnd', href: '/bd2/bnd', label: "B 'n' D" },
  { key: 'bd2-builds', href: '/bd2/builds', label: 'Builds' },
];

const DIGIMON_NAV_ITEMS: { key: NavSectionKey; href: string; label: string }[] = [
  { key: 'digimon', href: '/digimon', label: 'Digimon Hub' },
  { key: 'digimon-cards', href: '/digimon/cards', label: '301 Cards' },
  { key: 'digimon-fusion', href: '/digimon/fusion', label: 'Fusion Lab' },
  { key: 'digimon-decks', href: '/digimon/decks', label: 'Decks' },
];

const OCTOPATH_NAV_ITEMS: { key: NavSectionKey; href: string; label: string }[] = [
  { key: 'octopath', href: '/octopath', label: 'Octopath Hub' },
  { key: 'octopath-characters', href: '/octopath/characters', label: 'Travelers' },
  { key: 'octopath-skills', href: '/octopath/skills', label: 'Skills' },
  { key: 'octopath-equipment', href: '/octopath/equipment', label: 'Gear' },
  { key: 'octopath-enemies', href: '/octopath/enemies', label: 'Bestiary' },
  { key: 'octopath-shops', href: '/octopath/shops', label: 'Shops' },
  { key: 'octopath-npcs', href: '/octopath/npcs', label: 'NPCs' },
  { key: 'octopath-builds', href: '/octopath/builds', label: 'Builds' },
];

function resolveGameContext(active: NavSectionKey): 'bd2' | 'digimon' | 'octopath' | 'home' {
  if (active.startsWith('digimon')) return 'digimon';
  if (active.startsWith('octopath')) return 'octopath';
  if (active.startsWith('bd2')) return 'bd2';
  return 'home';
}

export function SiteHeader({ active = 'home' }: { active?: NavSectionKey }) {
  const game = resolveGameContext(active);
  const subItems =
    game === 'digimon'
      ? DIGIMON_NAV_ITEMS
      : game === 'octopath'
        ? OCTOPATH_NAV_ITEMS
        : game === 'bd2'
          ? BD2_NAV_ITEMS
          : [];

  const brandCrest =
    game === 'digimon'
      ? '/assets/digimon/ui/digivice.svg'
      : game === 'octopath'
        ? '/assets/octopath/ui/octopath-crest.svg'
        : '/assets/bd2/ui/bd2-crest.svg';

  const brandPill =
    game === 'digimon'
      ? 'Digimon Codex'
      : game === 'octopath'
        ? 'Octopath Codex'
        : game === 'bd2'
          ? 'BD2 Codex'
          : 'Multi-World';

  return (
    <header className="site-nav">
      <div className="site-nav-inner">
        <div className="brand-group" style={{ flexWrap: 'wrap' }}>
          <Link href="/" className="brand-title">
            <img src={brandCrest} alt="" width={28} height={28} aria-hidden="true" />
            <span>Game Guide</span>
            <span className="brand-pill">{brandPill}</span>
          </Link>

          <nav className="game-switcher" aria-label="Game world switcher">
            <Link href="/" className={`game-switch-pill ${game === 'home' ? 'active' : ''}`}>
              World
            </Link>
            <Link href="/bd2" className={`game-switch-pill ${game === 'bd2' ? 'active' : ''}`}>
              BD2
            </Link>
            <Link
              href="/digimon"
              className={`game-switch-pill ${game === 'digimon' ? 'active' : ''}`}
            >
              Digimon
            </Link>
            <Link
              href="/octopath"
              className={`game-switch-pill ${game === 'octopath' ? 'active' : ''}`}
            >
              Octopath
            </Link>
          </nav>
        </div>

        {subItems.length > 0 && (
          <nav className="nav-links" aria-label="Game section navigation">
            {subItems.map((item) => (
              <Link
                key={item.key}
                href={item.href}
                aria-current={active === item.key ? 'page' : undefined}
                className={`nav-link ${active === item.key ? 'active' : ''}`}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        )}

        <div className="nav-actions">
          <ThemeToggle />
          <UserMenu />
        </div>
      </div>
    </header>
  );
}
