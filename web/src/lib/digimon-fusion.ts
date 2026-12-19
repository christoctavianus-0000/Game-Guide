export interface DigimonCardRecord {
  no: string;
  slug: string;
  name: string;
  cardIcon?: string;
  level: string;
  specialty: 'Fire' | 'Ice' | 'Nature' | 'Darkness' | 'Rare' | 'Option' | string;
  hp?: string;
  dp?: string;
  plusP?: string;
  circle?: string;
  circleEffects?: string[];
  triangle?: string;
  triangleEffects?: string[];
  x?: string;
  xEffects?: string[];
  support?: string;
  effect?: string;
  category?: string;
  localIcon?: string;
  imagePath: string;
  materialValue: number | string;
  resultValue: number | string;
}

export interface SpecialFusionRule {
  card1: string;
  card2: string;
  result: string;
}

export interface DigimonFusionData {
  fusion_table: Record<string, string>;
  fusion_values?: Record<string, { material: number | string; result: number | string }>;
  special_fusions: SpecialFusionRule[];
}

export interface FusionCombination {
  card1: DigimonCardRecord;
  card2: DigimonCardRecord;
  type: 'special' | 'standard';
  sum?: number;
}

export interface ForwardFusionResult {
  type: 'special' | 'standard' | 'none';
  results: DigimonCardRecord[];
  resultColor?: string;
  sum?: number;
  ruleNote: string;
}

export interface ResolvedSpecialFusion {
  card1: DigimonCardRecord;
  card2: DigimonCardRecord;
  result: DigimonCardRecord;
}

export const SPEC_TO_COLOR: Record<string, string> = {
  Fire: 'Red',
  Ice: 'Blue',
  Nature: 'Green',
  Darkness: 'Black',
  Rare: 'Yellow',
  Option: 'Option',
};

export const COLOR_TO_SPEC: Record<string, string> = {
  Red: 'Fire',
  Blue: 'Ice',
  Green: 'Nature',
  Black: 'Darkness',
  Yellow: 'Rare',
  Option: 'Option',
};

export const SEARCH_ALIASES: Record<string, string> = {
  'omnimon 1': 'Omnimon I',
  'omnimon 2': 'Omnimon II',
  sylphymon: 'Silphymon',
  'h-kabuterimon': 'HerculesKabuterimon',
  diablomon: 'Diaboromon',
  orgemon: 'Ogremon',
  monocromon: 'Monochromon',
  braciomon: 'Brachiomon',
  gigidramon: 'Gigadramon',
  warumonzaemon: 'WaruMonzaemon',
  'net scape': 'Net Worm',
  netscape: 'Net Worm',
};

export function toDigimonCardSlug(card: { no: string | number; name: string }): string {
  const no = String(card.no ?? '').padStart(3, '0');
  const nameSlug = String(card.name ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `${no}-${nameSlug}`;
}

export function normalizeDigimonCard(raw: Record<string, unknown>): DigimonCardRecord {
  const no = String(raw.no ?? '').padStart(3, '0');
  const name = String(raw.name ?? '');
  const localIcon = typeof raw.localIcon === 'string' ? raw.localIcon : '';
  const basename = localIcon ? localIcon.split(/[\\/]/).pop() ?? '' : '';
  const imagePath =
    typeof raw.imagePath === 'string' && raw.imagePath
      ? raw.imagePath
      : basename
        ? `/assets/digimon/cards/${basename}`
        : '';

  return {
    no,
    slug:
      typeof raw.slug === 'string' && raw.slug
        ? raw.slug
        : toDigimonCardSlug({ no, name }),
    name,
    cardIcon: typeof raw.cardIcon === 'string' ? raw.cardIcon : undefined,
    level: String(raw.level ?? ''),
    specialty: String(raw.specialty ?? 'Option'),
    hp: typeof raw.hp === 'string' ? raw.hp : raw.hp !== undefined ? String(raw.hp) : '',
    dp: typeof raw.dp === 'string' ? raw.dp : raw.dp !== undefined ? String(raw.dp) : '',
    plusP: typeof raw.plusP === 'string' ? raw.plusP : raw.plusP !== undefined ? String(raw.plusP) : '',
    circle: typeof raw.circle === 'string' ? raw.circle : '',
    circleEffects: Array.isArray(raw.circleEffects) ? raw.circleEffects.map(String) : [],
    triangle: typeof raw.triangle === 'string' ? raw.triangle : '',
    triangleEffects: Array.isArray(raw.triangleEffects) ? raw.triangleEffects.map(String) : [],
    x: typeof raw.x === 'string' ? raw.x : '',
    xEffects: Array.isArray(raw.xEffects) ? raw.xEffects.map(String) : [],
    support: typeof raw.support === 'string' ? raw.support : '',
    effect: typeof raw.effect === 'string' ? raw.effect : undefined,
    category: typeof raw.category === 'string' ? raw.category : undefined,
    localIcon: localIcon || undefined,
    imagePath,
    materialValue:
      typeof raw.materialValue === 'number' || typeof raw.materialValue === 'string'
        ? raw.materialValue
        : '?',
    resultValue:
      typeof raw.resultValue === 'number' || typeof raw.resultValue === 'string'
        ? raw.resultValue
        : '?',
  };
}

export function resolveCardByName(
  cards: DigimonCardRecord[],
  query: string
): DigimonCardRecord | null {
  const clean = query.trim().toLowerCase();
  if (!clean) return null;
  const resolved = (SEARCH_ALIASES[clean] ?? clean).toLowerCase();
  return (
    cards.find((c) => c.name.toLowerCase() === resolved) ??
    cards.find((c) => c.slug.toLowerCase() === clean) ??
    cards.find((c) => c.no === clean.padStart(3, '0')) ??
    null
  );
}

function buildResultPool(
  cards: DigimonCardRecord[]
): Map<string, { card: DigimonCardRecord; rv: number }[]> {
  const map = new Map<string, { card: DigimonCardRecord; rv: number }[]>();
  for (const card of cards) {
    const rv = parseInt(String(card.resultValue), 10);
    const color = SPEC_TO_COLOR[card.specialty];
    if (!Number.isNaN(rv) && rv > 0 && color) {
      const list = map.get(color) ?? [];
      list.push({ card, rv });
      map.set(color, list);
    }
  }
  return map;
}

export function lookupResultColor(
  c1: DigimonCardRecord,
  c2: DigimonCardRecord,
  fusionData: DigimonFusionData
): string | undefined {
  const color1 = SPEC_TO_COLOR[c1.specialty];
  const color2 = SPEC_TO_COLOR[c2.specialty];
  if (!color1 || !color2) return undefined;
  return (
    fusionData.fusion_table[`${color1}+${color2}`] ??
    fusionData.fusion_table[`${color2}+${color1}`]
  );
}

export function resolveStandardFusion(
  c1: DigimonCardRecord,
  c2: DigimonCardRecord,
  cards: DigimonCardRecord[],
  fusionData: DigimonFusionData,
  resultPoolMap?: Map<string, { card: DigimonCardRecord; rv: number }[]>
): DigimonCardRecord[] {
  const m1 = parseInt(String(c1.materialValue), 10);
  const m2 = parseInt(String(c2.materialValue), 10);
  if (Number.isNaN(m1) || Number.isNaN(m2)) return [];

  const resultColor = lookupResultColor(c1, c2, fusionData);
  if (!resultColor) return [];

  const sum = m1 + m2;
  const pool = (resultPoolMap ?? buildResultPool(cards)).get(resultColor) ?? [];
  let targetPool = pool.filter((p) => p.rv === sum);

  if (targetPool.length === 0) {
    const lower = pool.filter((p) => p.rv < sum);
    if (lower.length === 0) return [];
    const maxLower = Math.max(...lower.map((p) => p.rv));
    targetPool = lower.filter((p) => p.rv === maxLower);
  }

  const isMaterial = (card: DigimonCardRecord) =>
    card.name === c1.name || card.name === c2.name;
  const allowed = targetPool.filter((p) => !isMaterial(p.card));
  if (allowed.length > 0) {
    return allowed.map((p) => p.card);
  }

  const baseRv = targetPool[0]?.rv ?? sum;
  const higher = pool.filter((p) => p.rv > baseRv && !isMaterial(p.card));
  if (higher.length === 0) return [];
  const nextValue = Math.min(...higher.map((p) => p.rv));
  return higher.filter((p) => p.rv === nextValue).map((p) => p.card);
}

export function resolveForwardFusion(
  c1: DigimonCardRecord,
  c2: DigimonCardRecord,
  cards: DigimonCardRecord[],
  fusionData: DigimonFusionData
): ForwardFusionResult {
  const n1 = c1.name.toLowerCase();
  const n2 = c2.name.toLowerCase();

  for (const sf of fusionData.special_fusions) {
    const s1 = sf.card1.toLowerCase();
    const s2 = sf.card2.toLowerCase();
    if ((n1 === s1 && n2 === s2) || (n1 === s2 && n2 === s1)) {
      const target = resolveCardByName(cards, sf.result);
      if (target) {
        return {
          type: 'special',
          results: [target],
          resultColor: SPEC_TO_COLOR[target.specialty],
          ruleNote: 'Special Fusion recipe — overrides standard material value summation.',
        };
      }
    }
  }

  const m1 = parseInt(String(c1.materialValue), 10);
  const m2 = parseInt(String(c2.materialValue), 10);
  if (Number.isNaN(m1) || Number.isNaN(m2)) {
    return {
      type: 'none',
      results: [],
      ruleNote: 'One or both materials have Material Value "?" and cannot be fused in standard fusion.',
    };
  }

  const resultColor = lookupResultColor(c1, c2, fusionData);
  const results = resolveStandardFusion(c1, c2, cards, fusionData);
  if (results.length === 0) {
    return {
      type: 'none',
      results: [],
      resultColor,
      sum: m1 + m2,
      ruleNote: 'No eligible result card found in the resulting specialty pool.',
    };
  }

  const sum = m1 + m2;
  const actualRv = parseInt(String(results[0].resultValue), 10);
  let ruleNote = `Exact match at ${resultColor} Result Value ${sum}.`;
  if (actualRv < sum) {
    ruleNote = `Missing Result Value ${sum} in ${resultColor} pool — fell back to closest lower Result Value ${actualRv}.`;
  } else if (actualRv > sum) {
    ruleNote = `Never-a-Material rule triggered (sum ${sum} matched an input card) — bumped to next higher Result Value ${actualRv}.`;
  }

  return {
    type: 'standard',
    results,
    resultColor,
    sum,
    ruleNote,
  };
}

export function findCombinations(
  targetCard: DigimonCardRecord,
  cards: DigimonCardRecord[],
  fusionData: DigimonFusionData
): FusionCombination[] {
  const combos: FusionCombination[] = [];
  const seenPairs = new Set<string>();
  const targetName = targetCard.name.toLowerCase();

  const pairKey = (a: DigimonCardRecord, b: DigimonCardRecord) =>
    a.name <= b.name ? `${a.name}::${b.name}` : `${b.name}::${a.name}`;

  for (const sf of fusionData.special_fusions) {
    if (sf.result.toLowerCase() === targetName) {
      const c1 = resolveCardByName(cards, sf.card1);
      const c2 = resolveCardByName(cards, sf.card2);
      if (c1 && c2) {
        seenPairs.add(pairKey(c1, c2));
        combos.push({ card1: c1, card2: c2, type: 'special' });
      }
    }
  }

  const targetResultVal = parseInt(String(targetCard.resultValue), 10);
  const targetColor = SPEC_TO_COLOR[targetCard.specialty];
  if (!Number.isNaN(targetResultVal) && targetResultVal > 0 && targetColor) {
    const resultPoolMap = buildResultPool(cards);
    for (let i = 0; i < cards.length; i += 1) {
      const c1 = cards[i];
      const m1 = parseInt(String(c1.materialValue), 10);
      if (Number.isNaN(m1)) continue;

      for (let j = i; j < cards.length; j += 1) {
        const c2 = cards[j];
        const m2 = parseInt(String(c2.materialValue), 10);
        if (Number.isNaN(m2)) continue;

        if (lookupResultColor(c1, c2, fusionData) !== targetColor) continue;
        const resolved = resolveStandardFusion(c1, c2, cards, fusionData, resultPoolMap);
        if (!resolved.some((r) => r.name === targetCard.name)) continue;

        const key = pairKey(c1, c2);
        if (!seenPairs.has(key)) {
          seenPairs.add(key);
          combos.push({ card1: c1, card2: c2, type: 'standard', sum: m1 + m2 });
        }
      }
    }
  }

  return combos;
}

export function getAllSpecialFusions(
  cards: DigimonCardRecord[],
  fusionData: DigimonFusionData
): ResolvedSpecialFusion[] {
  const out: ResolvedSpecialFusion[] = [];
  for (const sf of fusionData.special_fusions) {
    const card1 = resolveCardByName(cards, sf.card1);
    const card2 = resolveCardByName(cards, sf.card2);
    const result = resolveCardByName(cards, sf.result);
    if (card1 && card2 && result) {
      out.push({ card1, card2, result });
    }
  }
  return out;
}
