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
  | 'bd2-builds';

const NAV_ITEMS: { key: NavSectionKey; href: string; label: string }[] = [
  { key: 'home', href: '/', label: 'World' },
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

export function SiteHeader({ active = 'home' }: { active?: NavSectionKey }) {
  return (
    <header className="site-nav">
      <div className="site-nav-inner">
        <div className="brand-group">
          <Link href="/" className="brand-title">
            <img
              src="/assets/bd2/ui/bd2-crest.svg"
              alt=""
              width={28}
              height={28}
              aria-hidden="true"
            />
            <span>Game Guide</span>
            <span className="brand-pill">BD2 Live</span>
          </Link>
        </div>

        <nav className="nav-links" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => (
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

        <div className="nav-actions">
          <ThemeToggle />
          <UserMenu />
        </div>
      </div>
    </header>
  );
}
