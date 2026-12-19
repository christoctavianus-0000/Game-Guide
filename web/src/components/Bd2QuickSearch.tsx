'use client';

import { GameQuickSearch } from '@/components/GameQuickSearch';

const KIND_LABELS: Record<string, string> = {
  all: 'All Kinds',
  job: 'Jobs',
  ability: 'Abilities',
  equipment: 'Equipment',
  enemy: 'Bestiary',
  quest: 'Quests',
  shop: 'Shops',
  bnd_card: "B 'n' D Cards",
};

export function Bd2QuickSearch() {
  return (
    <GameQuickSearch
      game="bd2"
      sectionLabel="Server-side Bravely Default II global search"
      placeholder="Search across all 1,166 BD2 entries (e.g. Bravebearer, Godspeed Strike, Selene)..."
      ariaLabel="Global Bravely Default II search"
      kindLabels={KIND_LABELS}
      noun="entries"
      emptyText="No matching records found."
    />
  );
}
