'use client';

import { GameQuickSearch } from '@/components/GameQuickSearch';

export function DigimonQuickSearch() {
  return (
    <GameQuickSearch
      game="digimon"
      defaultKind="card"
      sectionLabel="Search Digimon cards"
      placeholder="Search all 301 Digimon & Option cards (e.g. Imperialdramon, Agumon, Net Worm, 001)..."
      ariaLabel="Search Digimon Card Battle database"
      noun="cards"
      emptyText="No matching cards found."
      badgeMode="specialty"
    />
  );
}
