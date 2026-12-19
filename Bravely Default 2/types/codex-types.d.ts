/**
 * TypeScript type definitions for Bravely Default II Codex globals.
 */

interface JobAptitudes {
  sword: string;
  dagger: string;
  axe: string;
  spear: string;
  bow: string;
  staff: string;
  shield: string;
}

interface JobJpCurveStep {
  level: number;
  jpRequired: number;
  cumulativeJp: number;
  milestone?: string;
}

interface JobEntry {
  id: string;
  name: string;
  jpName?: string;
  romaji?: string;
  role: string;
  asteriskHolder: string | null;
  chapterUnlocked: string | null;
  iconPath: string;
  specialty1: string;
  specialty2: string | null;
  aptitudes: JobAptitudes;
  jpToMaster?: number;
  jpToLegend?: number;
  jpCurve?: JobJpCurveStep[];
}

interface AbilityEntry {
  id: string;
  name: string;
  job: string;
  jobId?: string;
  level: number;
  type: string;
  isPassive?: boolean;
  category?: string;
  cost: string;
  target?: string;
  effect: string;
  description?: string;
  modifier?: string;
}

interface EquipmentStats {
  weight?: number;
  pAtk?: number;
  mAtk?: number;
  pDef?: number;
  mDef?: number;
  critical?: number;
  aim?: number;
  evade?: number;
  speed?: number;
  restorePts?: number;
}

interface EquipmentEntry {
  id: string;
  name: string;
  category: string;
  subtype: string;
  subCategory?: string;
  type?: string;
  number?: string;
  pAtk?: number;
  mAtk?: number;
  pDef?: number;
  mDef?: number;
  aim?: number;
  crit?: number;
  evasion?: number;
  speed?: number;
  weight: number;
  cost?: number;
  price: number | null;
  acquire?: string;
  source: string | null;
  description?: string;
  effect: string | null;
  isTribulation?: boolean;
  stats?: EquipmentStats;
}

interface EnemyStats {
  exp?: number;
  jp?: number;
  pg?: number;
}

interface EnemySpawnCoords {
  region: string;
  sector: string;
  x: number;
  y: number;
  landmark: string;
  directions: string;
}

interface EnemyEntry {
  id: string;
  name: string;
  classification?: string;
  family: string;
  level: number | null;
  hp: string | number | null;
  isBoss: boolean;
  isAsteriskHolder?: boolean;
  chapter?: string;
  location: string | null;
  spawnCoords?: EnemySpawnCoords;
  weaknesses: string[];
  resistances?: string[];
  immunities?: string[];
  drops: string[];
  steals: string[];
  notes?: string;
  stats?: EnemyStats;
}

interface QuestEntry {
  id: string;
  number: number;
  name: string;
  chapter: string;
  client: string;
  location: string;
  objective: string;
  rewards: string;
  stars: number;
}

interface ShopItem {
  id: string;
  name: string;
  category: string;
  price: number;
  description: string;
  isEquipment: boolean;
  equipId: string | null;
}

interface ShopEntry {
  id: string;
  name: string;
  town: string;
  chapter: string;
  region: string;
  description: string;
  itemCount: number;
  inventory: ShopItem[];
}

interface BndCardEntry {
  id: string;
  name: string;
  index?: string;
  tier?: number;
  classification: string;
  family?: string;
  rules?: string[];
  effect: string;
  opponent?: string;
  region?: string;
  rank?: string;
  image?: string;
}

interface BndOpponentEntry {
  id: string;
  name: string;
  region: string;
  location: string;
  rank: string;
  deckTheme: string;
  signatureCards: string[];
  rewardCards: string[];
  strategyTip: string;
}

interface BD2Utilities {
  escapeHtml(str: any): string;
  formatValue(val: any): string;
  debounce(fn: any, delay: number): (this: any, ...args: any[]) => void;
  getFavorites(key: string): string[];
  toggleFavorite(key: string, id: string): boolean;
  isFavorite(key: string, id: string): boolean;
  openModal(contentHtml: string): void;
  closeModal(): void;
  initModal(): void;
  initSearchClear(): void;
  syncClearSearchBtn(input: HTMLInputElement | null, btn: HTMLElement | null): void;
}

interface Window {
  jobData: JobEntry[];
  abilityData: AbilityEntry[];
  equipmentData: EquipmentEntry[];
  enemyData: EnemyEntry[];
  questData: QuestEntry[];
  shopData: ShopEntry[];
  bndCardData: BndCardEntry[];
  bndOpponentData?: BndOpponentEntry[];
  BD2: BD2Utilities;
  bd2Theme: {
    get(): string;
    set(theme: string, save?: boolean): void;
    toggle(): void;
  };
}
