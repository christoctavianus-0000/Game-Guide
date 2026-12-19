'use client';

import { GameQuickSearch } from '@/components/GameQuickSearch';

const KIND_LABELS: Record<string, string> = {
  all: 'All Kinds',
  character: 'Travelers',
  job: 'Jobs',
  skill: 'Skills',
  equipment: 'Gear',
  enemy: 'Bestiary',
  shop: 'Shops',
  npc: 'NPCs',
};

export function OctopathQuickSearch() {
  return (
    <GameQuickSearch
      game="octopath"
      sectionLabel="Search Octopath Traveler 0 database"
      placeholder="Search across all 2,936 Octopath entries (e.g. Stia, Abide, Necronomicon, Wishvale)..."
      ariaLabel="Global Octopath Traveler 0 search"
      kindLabels={KIND_LABELS}
      noun="entries"
      emptyText="No matching records found."
    />
  );
}
