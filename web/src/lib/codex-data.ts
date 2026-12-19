import fs from 'node:fs';
import path from 'node:path';
import { and, asc, desc, eq, ilike, inArray, ne, or } from 'drizzle-orm';
import {
  readFallbackOctopathCharacters,
  readFallbackOctopathJobs,
  readFallbackOctopathShops,
  readOctopathJsonArray,
} from '@/lib/octopath-data';
import { getDb } from '@/db';
import { buildVotes, builds, entities, user } from '@/db/schema';

export interface Bd2JobJpCurveStep {
  level: number;
  jpRequired: number;
  cumulativeJp: number;
  milestone?: string;
}

export interface Bd2JobRecord {
  id: string;
  name: string;
  jpName?: string;
  romaji?: string;
  role: string;
  unlockChapter: string;
  unlockLocation?: string;
  asteriskHolder: string;
  specialties: string[];
  specialty1?: string;
  specialty2?: string;
  aptitudes: Record<string, string>;
  jpToMaster?: number;
  jpToLegend?: number;
  jpCurve?: Bd2JobJpCurveStep[];
  description: string;
  notes?: string;
}

export interface Bd2AbilityRecord {
  id: string;
  name: string;
  job: string;
  jobId: string;
  level: number;
  type: 'Command' | 'Support' | string;
  isPassive?: boolean;
  category?: string;
  cost: string;
  target?: string;
  effect: string;
  description?: string;
  modifier?: string;
}

export interface Bd2EquipmentRecord {
  id: string;
  name: string;
  category: string;
  subCategory?: string;
  subtype?: string;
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
  weight?: number;
  cost?: number;
  price?: number;
  acquire?: string;
  source?: string;
  description?: string;
  effect?: string;
}

export interface Bd2EnemySpawnCoords {
  region: string;
  sector: string;
  x: number;
  y: number;
  landmark: string;
  directions: string;
}

export interface Bd2EnemyRecord {
  id: string;
  name: string;
  classification: string;
  family?: string;
  isBoss?: boolean;
  isAsteriskHolder?: boolean;
  chapter?: string;
  location?: string;
  spawnCoords?: Bd2EnemySpawnCoords;
  level?: number | string;
  hp?: string | number;
  weaknesses?: string[];
  resistances?: string[];
  immunities?: string[];
  drops?: string[];
  steals?: string[];
  notes?: string;
}

export interface Bd2QuestRecord {
  id: string;
  number?: string;
  name: string;
  chapter: string;
  location?: string;
  client?: string;
  reward?: string;
  rewards?: string;
  difficulty?: number;
  stars?: number;
  description?: string;
  objective?: string;
}

export interface Bd2ShopItemRecord {
  id: string;
  name: string;
  category: string;
  price?: number | string | null;
  description?: string;
  isEquipment?: boolean;
  equipId?: string | null;
}

export interface Bd2ShopRecord {
  id: string;
  name: string;
  town: string;
  chapter?: string;
  region?: string;
  description?: string;
  itemCount?: number;
  inventory: Bd2ShopItemRecord[];
}

export interface Bd2BndCardRecord {
  id: string;
  index: string;
  name: string;
  classification: string;
  family?: string;
  tier: number;
  effect: string;
  opponent?: string;
  region?: string;
  rank?: string;
  image?: string;
  localFallback?: string;
}

export interface Bd2BndOpponentRecord {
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

export interface Bd2Stats {
  jobs: number;
  abilities: number;
  equipment: number;
  enemies: number;
  quests: number;
  shops: number;
  bndCards: number;
  source: 'postgres' | 'json-fallback';
}

export interface SearchResultItem {
  id: string;
  gameSlug: string;
  kind: string;
  slug: string;
  name: string;
  category: string;
  summary: string;
  href: string | null;
}

export interface PartyMemberSlot {
  character: 'Seth' | 'Gloria' | 'Elvis' | 'Adelle';
  mainJob: string;
  subJob: string;
  passives: string[];
  notes?: string;
}

export interface PublicBuildView {
  id: string;
  gameSlug: string;
  title: string;
  description: string;
  members: PartyMemberSlot[];
  upvotesCount: number;
  viewerVoted: boolean;
  authorId: string;
  authorName: string;
  createdAt: string;
}

const BD2_DIR = path.resolve(process.cwd(), '..', 'Bravely Default 2');
const jsonCache = new Map<string, unknown[]>();
let cachedDigimonJson: Record<string, unknown>[] | null = null;

function readFallbackDigimonCards(): Record<string, unknown>[] {
  if (cachedDigimonJson) return cachedDigimonJson;
  const digimonPath = path.resolve(process.cwd(), '..', 'Digimon Card Battle', 'allCards.json');
  if (!fs.existsSync(digimonPath)) return [];
  const parsed = JSON.parse(fs.readFileSync(digimonPath, 'utf8'));
  cachedDigimonJson = Array.isArray(parsed) ? (parsed as Record<string, unknown>[]) : [];
  return cachedDigimonJson;
}

function escapeIlike(value: string): string {
  return value.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

function scoreSearchMatch(lowerQuery: string, name: string, summary: string, extraText: string): number {
  const lowerName = name.toLowerCase();
  if (lowerName === lowerQuery) return 4;
  if (lowerName.startsWith(lowerQuery)) return 3;
  if (lowerName.includes(lowerQuery)) return 2;
  if (summary.toLowerCase().includes(lowerQuery) || extraText.toLowerCase().includes(lowerQuery)) return 1;
  return 0;
}

function readFallbackJson<T>(filename: string): T[] {
  if (jsonCache.has(filename)) {
    return jsonCache.get(filename) as T[];
  }
  const fullPath = path.join(BD2_DIR, filename);
  if (!fs.existsSync(fullPath)) return [];
  const parsed = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
  const arr = Array.isArray(parsed) ? parsed : [];
  jsonCache.set(filename, arr);
  return arr as T[];
}

async function loadEntitiesByKind<T>(kind: string, fallbackJson: string): Promise<T[]> {
  const db = getDb();
  if (db) {
    try {
      const rows = await db
        .select({ data: entities.data })
        .from(entities)
        .where(and(eq(entities.gameSlug, 'bd2'), eq(entities.kind, kind)))
        .orderBy(asc(entities.name));
      if (rows.length > 0) {
        return rows.map((r) => r.data as unknown as T);
      }
    } catch {
      // Fallback to local JSON
    }
  }
  return readFallbackJson<T>(fallbackJson);
}

export function buildEntityHref(
  gameSlug: string,
  kind: string,
  slug: string,
  data?: Record<string, unknown>
): string | null {
  if (gameSlug === 'digimon') {
    if (kind === 'card') return `/digimon/cards/${encodeURIComponent(slug)}`;
    if (kind === 'fusion_config') return '/digimon/fusion';
    return null;
  }
  const name = typeof data?.name === 'string' ? data.name : '';
  if (gameSlug === 'octopath') {
    switch (kind) {
      case 'character':
        return `/octopath/characters/${encodeURIComponent(slug)}`;
      case 'job':
        return `/octopath/characters#job-${encodeURIComponent(slug)}`;
      case 'skill':
        return `/octopath/skills?q=${encodeURIComponent(name || slug)}`;
      case 'equipment':
        return `/octopath/equipment?q=${encodeURIComponent(name || slug)}`;
      case 'enemy':
        return `/octopath/enemies?q=${encodeURIComponent(name || slug)}`;
      case 'shop':
        return `/octopath/shops?town=${encodeURIComponent(slug)}`;
      case 'npc':
        return `/octopath/npcs?q=${encodeURIComponent(name || slug)}`;
      default:
        return null;
    }
  }
  if (gameSlug !== 'bd2') return null;
  switch (kind) {
    case 'job':
      return `/bd2/jobs/${encodeURIComponent(slug)}`;
    case 'ability': {
      const jobId = typeof data?.jobId === 'string' ? data.jobId : '';
      return jobId
        ? `/bd2/jobs/${encodeURIComponent(jobId)}#ability-${encodeURIComponent(slug)}`
        : `/bd2/abilities?q=${encodeURIComponent(name || slug)}`;
    }
    case 'equipment':
      return `/bd2/equipment?q=${encodeURIComponent(name || slug)}`;
    case 'enemy':
      return `/bd2/bestiary?q=${encodeURIComponent(name || slug)}`;
    case 'quest':
      return `/bd2/quests?q=${encodeURIComponent(name || slug)}`;
    case 'shop':
      return `/bd2/shops?town=${encodeURIComponent(slug)}`;
    case 'bnd_card':
      return `/bd2/bnd?q=${encodeURIComponent(name || slug)}`;
    default:
      return null;
  }
}

export async function getBd2Stats(): Promise<Bd2Stats> {
  const db = getDb();
  if (db) {
    try {
      const rows = await db
        .select({ kind: entities.kind })
        .from(entities)
        .where(eq(entities.gameSlug, 'bd2'));

      if (rows.length > 0) {
        const countByKind: Record<string, number> = {};
        for (const r of rows) {
          countByKind[r.kind] = (countByKind[r.kind] ?? 0) + 1;
        }
        return {
          jobs: countByKind.job ?? 0,
          abilities: countByKind.ability ?? 0,
          equipment: countByKind.equipment ?? 0,
          enemies: countByKind.enemy ?? 0,
          quests: countByKind.quest ?? 0,
          shops: countByKind.shop ?? 0,
          bndCards: countByKind.bnd_card ?? 0,
          source: 'postgres',
        };
      }
    } catch {
      // Fallback cleanly
    }
  }

  return {
    jobs: readFallbackJson('jobData.json').length,
    abilities: readFallbackJson('abilityData.json').length,
    equipment: readFallbackJson('equipmentData.json').length,
    enemies: readFallbackJson('enemyData.json').length,
    quests: readFallbackJson('questData.json').length,
    shops: readFallbackJson('shopData.json').length,
    bndCards: readFallbackJson('bndCardData.json').length,
    source: 'json-fallback',
  };
}

export async function getBd2Jobs(): Promise<Bd2JobRecord[]> {
  return loadEntitiesByKind<Bd2JobRecord>('job', 'jobData.json');
}

export async function getBd2Abilities(): Promise<Bd2AbilityRecord[]> {
  const list = await loadEntitiesByKind<Bd2AbilityRecord>('ability', 'abilityData.json');
  return list.sort((a, b) => a.job.localeCompare(b.job) || (Number(a.level) || 0) - (Number(b.level) || 0) || a.name.localeCompare(b.name));
}

export async function getBd2Equipment(): Promise<Bd2EquipmentRecord[]> {
  return loadEntitiesByKind<Bd2EquipmentRecord>('equipment', 'equipmentData.json');
}

export async function getBd2Enemies(): Promise<Bd2EnemyRecord[]> {
  return loadEntitiesByKind<Bd2EnemyRecord>('enemy', 'enemyData.json');
}

export async function getBd2Quests(): Promise<Bd2QuestRecord[]> {
  const list = await loadEntitiesByKind<Bd2QuestRecord>('quest', 'questData.json');
  return list.sort((a, b) => String(a.number ?? '').localeCompare(String(b.number ?? '')));
}

export async function getBd2Shops(): Promise<Bd2ShopRecord[]> {
  return loadEntitiesByKind<Bd2ShopRecord>('shop', 'shopData.json');
}

export async function getBd2BndCards(): Promise<Bd2BndCardRecord[]> {
  const list = await loadEntitiesByKind<Bd2BndCardRecord>('bnd_card', 'bndCardData.json');
  return list.sort((a, b) => String(a.index ?? '').localeCompare(String(b.index ?? '')));
}

export async function getBd2BndOpponents(): Promise<Bd2BndOpponentRecord[]> {
  return loadEntitiesByKind<Bd2BndOpponentRecord>('bnd_opponent', 'bndOpponentData.json');
}

export async function getBd2JobBySlug(slug: string): Promise<Bd2JobRecord | null> {
  const db = getDb();
  if (db) {
    try {
      const rows = await db
        .select({ data: entities.data })
        .from(entities)
        .where(and(eq(entities.gameSlug, 'bd2'), eq(entities.kind, 'job'), eq(entities.slug, slug)))
        .limit(1);
      if (rows[0]) {
        return rows[0].data as unknown as Bd2JobRecord;
      }
    } catch {
      // Fallback
    }
  }

  const jobs = readFallbackJson<Bd2JobRecord>('jobData.json');
  return jobs.find((j) => j.id === slug) ?? null;
}

export async function getBd2AbilitiesByJobId(jobId: string): Promise<Bd2AbilityRecord[]> {
  const all = await getBd2Abilities();
  return all
    .filter((a) => a.jobId === jobId)
    .sort((a, b) => (Number(a.level) || 0) - (Number(b.level) || 0) || a.name.localeCompare(b.name));
}

export async function searchEntities(options: {
  game?: string;
  kind?: string;
  q: string;
  limit?: number;
}): Promise<{ items: SearchResultItem[]; source: 'postgres' | 'json-fallback' }> {
  const query = options.q.trim();
  const limit = Math.min(Math.max(options.limit ?? 24, 1), 60);
  const game = options.game || 'bd2';

  if (!query) {
    return { items: [], source: getDb() ? 'postgres' : 'json-fallback' };
  }

  const db = getDb();
  const lower = query.toLowerCase();

  if (db) {
    try {
      const pattern = `%${escapeIlike(query)}%`;
      const conditions = [
        eq(entities.gameSlug, game),
        or(ilike(entities.name, pattern), ilike(entities.searchText, pattern)),
      ];
      if (options.kind && options.kind !== 'all') {
        conditions.push(eq(entities.kind, options.kind));
      } else if (game === 'digimon') {
        conditions.push(ne(entities.kind, 'fusion_config'));
      }

      const fetchLimit = Math.min(limit * 4, 120);
      const rows = await db
        .select({
          id: entities.id,
          gameSlug: entities.gameSlug,
          kind: entities.kind,
          slug: entities.slug,
          name: entities.name,
          category: entities.category,
          summary: entities.summary,
          data: entities.data,
        })
        .from(entities)
        .where(and(...conditions))
        .limit(fetchLimit);

      const ranked = rows
        .map((r) => ({
          row: r,
          score: scoreSearchMatch(lower, r.name, r.summary, ''),
        }))
        .sort((a, b) => b.score - a.score || a.row.name.localeCompare(b.row.name))
        .slice(0, limit);

      return {
        items: ranked.map(({ row: r }) => ({
          id: r.id,
          gameSlug: r.gameSlug,
          kind: r.kind,
          slug: r.slug,
          name: r.name,
          category: r.category,
          summary: r.summary,
          href: buildEntityHref(r.gameSlug, r.kind, r.slug, r.data),
        })),
        source: 'postgres',
      };
    } catch {
      // Fallback to local JSON only when DB query errors
    }
  }

  const scoredResults: { item: SearchResultItem; score: number }[] = [];

  if (game === 'digimon') {
    if (!options.kind || options.kind === 'all' || options.kind === 'card') {
      const digiCards = readFallbackDigimonCards();
      for (const c of digiCards) {
        const no = String(c.no ?? '').padStart(3, '0');
        const name = String(c.name ?? '');
        const slug = `${no}-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')}`;
        const summary = `#${no} Lv.${String(c.level ?? '-')} ${String(c.specialty ?? 'Option')}${c.hp ? ` · HP ${String(c.hp)}` : ''}`;
        const score = scoreSearchMatch(lower, name, summary, JSON.stringify(c));
        if (score > 0) {
          scoredResults.push({
            score,
            item: {
              id: `digimon:card:${slug}`,
              gameSlug: 'digimon',
              kind: 'card',
              slug,
              name,
              category: String(c.specialty ?? 'Option'),
              summary,
              href: `/digimon/cards/${encodeURIComponent(slug)}`,
            },
          });
        }
      }
    }
    scoredResults.sort((a, b) => b.score - a.score || a.item.name.localeCompare(b.item.name));
    return { items: scoredResults.slice(0, limit).map((s) => s.item), source: 'json-fallback' };
  }

  if (game === 'octopath') {
    const pushOctopath = (
      kind: string,
      rows: Record<string, unknown>[],
      getName: (r: Record<string, unknown>) => string,
      getCategory: (r: Record<string, unknown>) => string,
      getSummary: (r: Record<string, unknown>) => string
    ) => {
      if (options.kind && options.kind !== 'all' && options.kind !== kind) return;
      for (const r of rows) {
        const slug = String(r.id ?? '');
        const name = getName(r);
        const summary = getSummary(r);
        const score = scoreSearchMatch(lower, name, summary, JSON.stringify(r));
        if (score > 0) {
          scoredResults.push({
            score,
            item: {
              id: `octopath:${kind}:${slug}`,
              gameSlug: 'octopath',
              kind,
              slug,
              name,
              category: getCategory(r),
              summary,
              href: buildEntityHref('octopath', kind, slug, r),
            },
          });
        }
      }
    };

    pushOctopath(
      'character',
      readFallbackOctopathCharacters() as unknown as Record<string, unknown>[],
      (r) => String(r.name ?? ''),
      (r) => String(r.job ?? 'Traveler'),
      (r) => `${String(r.job ?? '')} · ${String(r.weapons ?? '')}`
    );
    pushOctopath(
      'job',
      readFallbackOctopathJobs() as unknown as Record<string, unknown>[],
      (r) => String(r.name ?? ''),
      () => 'Protagonist Job',
      (r) => String(r.weapons ?? '')
    );
    pushOctopath(
      'skill',
      readOctopathJsonArray('skillData.json'),
      (r) => String(r.name ?? ''),
      (r) => String(r.category ?? 'Skill'),
      (r) => String(r.detail ?? '')
    );
    pushOctopath(
      'equipment',
      readOctopathJsonArray('equipmentData.json'),
      (r) => String(r.name ?? ''),
      (r) => String(r.type ?? 'Gear'),
      (r) => String(r.effect ?? r.source ?? '')
    );
    pushOctopath(
      'enemy',
      readOctopathJsonArray('enemyData.json'),
      (r) => String(r.name ?? ''),
      (r) => String(r.type ?? 'Regular'),
      (r) => `${String(r.area ?? '')} · Lv.${String(r.level ?? '—')} · Shields ${String(r.shields ?? '—')}`
    );
    pushOctopath(
      'shop',
      readFallbackOctopathShops() as unknown as Record<string, unknown>[],
      (r) => String(r.location ?? ''),
      () => 'Town Shop',
      (r) => `${String(r.location ?? '')}`
    );
    pushOctopath(
      'npc',
      readOctopathJsonArray('npcData.json'),
      (r) => String(r.name ?? ''),
      (r) => String(r.type ?? 'NPC'),
      (r) => `${String(r.area ?? '')}${r.subArea ? ` · ${String(r.subArea)}` : ''}`
    );
    scoredResults.sort((a, b) => b.score - a.score || a.item.name.localeCompare(b.item.name));
    return { items: scoredResults.slice(0, limit).map((s) => s.item), source: 'json-fallback' };
  }

  const pushIfMatch = (
    kind: string,
    rows: Record<string, unknown>[],
    getSummary: (r: Record<string, unknown>) => string,
    getCategory: (r: Record<string, unknown>) => string
  ) => {
    if (options.kind && options.kind !== 'all' && options.kind !== kind) return;
    for (const r of rows) {
      const slug = String(r.id ?? '');
      const name = String(r.name ?? r.town ?? '');
      const summary = getSummary(r);
      const score = scoreSearchMatch(lower, name, summary, JSON.stringify(r));
      if (score > 0) {
        scoredResults.push({
          score,
          item: {
            id: `bd2:${kind}:${slug}`,
            gameSlug: 'bd2',
            kind,
            slug,
            name,
            category: getCategory(r),
            summary,
            href: buildEntityHref('bd2', kind, slug, r),
          },
        });
      }
    }
  };

  pushIfMatch('job', readFallbackJson('jobData.json'), (r) => String(r.description ?? ''), (r) => String(r.role ?? 'Job'));
  pushIfMatch('ability', readFallbackJson('abilityData.json'), (r) => `${String(r.job ?? '')} Lv.${String(r.level ?? '')} — ${String(r.effect ?? '')}`, (r) => String(r.type ?? 'Command'));
  pushIfMatch('equipment', readFallbackJson('equipmentData.json'), (r) => `${String(r.subCategory ?? r.category ?? '')} — ${String(r.effect ?? r.description ?? '')}`, (r) => String(r.category ?? 'Equipment'));
  pushIfMatch('enemy', readFallbackJson('enemyData.json'), (r) => `${String(r.classification ?? '')} · Lv.${String(r.level ?? '')} · HP ${String(r.hp ?? '—')}`, (r) => String(r.classification ?? 'Monster'));
  pushIfMatch('quest', readFallbackJson('questData.json'), (r) => `${String(r.chapter ?? '')} · ${String(r.location ?? '')} · ${String(r.reward ?? '')}`, (r) => String(r.chapter ?? 'Sidequest'));
  pushIfMatch('shop', readFallbackJson('shopData.json'), (r) => `${String(r.town ?? '')} (${String(r.region ?? '')})`, (r) => String(r.chapter ?? 'Shop'));
  pushIfMatch('bnd_card', readFallbackJson('bndCardData.json'), (r) => `★${String(r.tier ?? '1')} ${String(r.classification ?? '')} — ${String(r.effect ?? '')}`, (r) => String(r.classification ?? 'Monster'));

  scoredResults.sort((a, b) => b.score - a.score || a.item.name.localeCompare(b.item.name));
  return { items: scoredResults.slice(0, limit).map((s) => s.item), source: 'json-fallback' };
}

export async function getPublicBd2Builds(viewerUserId?: string | null): Promise<PublicBuildView[]> {
  const db = getDb();
  if (!db) return [];

  try {
    const rows = await db
      .select({
        id: builds.id,
        gameSlug: builds.gameSlug,
        title: builds.title,
        description: builds.description,
        payload: builds.payload,
        upvotesCount: builds.upvotesCount,
        authorId: builds.userId,
        authorName: user.name,
        createdAt: builds.createdAt,
      })
      .from(builds)
      .innerJoin(user, eq(builds.userId, user.id))
      .where(and(eq(builds.gameSlug, 'bd2'), eq(builds.isPublic, true)))
      .orderBy(desc(builds.upvotesCount), desc(builds.createdAt))
      .limit(50);

    let votedSet = new Set<string>();
    if (viewerUserId && rows.length > 0) {
      const votes = await db
        .select({ buildId: buildVotes.buildId })
        .from(buildVotes)
        .where(and(eq(buildVotes.userId, viewerUserId), inArray(buildVotes.buildId, rows.map((r) => r.id))));
      votedSet = new Set(votes.map((v) => v.buildId));
    }

    return rows.map((r) => {
      const payload = (r.payload ?? {}) as { members?: PartyMemberSlot[] };
      return {
        id: r.id,
        gameSlug: r.gameSlug,
        title: r.title,
        description: r.description,
        members: Array.isArray(payload.members) ? payload.members : [],
        upvotesCount: r.upvotesCount,
        viewerVoted: votedSet.has(r.id),
        authorId: r.authorId,
        authorName: r.authorName,
        createdAt: r.createdAt.toISOString(),
      };
    });
  } catch {
    return [];
  }
}

export async function getBd2BuildById(
  id: string,
  viewerUserId?: string | null
): Promise<PublicBuildView | null> {
  const db = getDb();
  if (!db) return null;

  try {
    const rows = await db
      .select({
        id: builds.id,
        gameSlug: builds.gameSlug,
        title: builds.title,
        description: builds.description,
        payload: builds.payload,
        isPublic: builds.isPublic,
        upvotesCount: builds.upvotesCount,
        authorId: builds.userId,
        authorName: user.name,
        createdAt: builds.createdAt,
      })
      .from(builds)
      .innerJoin(user, eq(builds.userId, user.id))
      .where(and(eq(builds.id, id), eq(builds.gameSlug, 'bd2')))
      .limit(1);

    const row = rows[0];
    if (!row || (!row.isPublic && row.authorId !== viewerUserId)) {
      return null;
    }

    let viewerVoted = false;
    if (viewerUserId) {
      const voteRows = await db
        .select({ buildId: buildVotes.buildId })
        .from(buildVotes)
        .where(and(eq(buildVotes.userId, viewerUserId), eq(buildVotes.buildId, row.id)))
        .limit(1);
      viewerVoted = voteRows.length > 0;
    }

    const payload = (row.payload ?? {}) as { members?: PartyMemberSlot[] };
    return {
      id: row.id,
      gameSlug: row.gameSlug,
      title: row.title,
      description: row.description,
      members: Array.isArray(payload.members) ? payload.members : [],
      upvotesCount: row.upvotesCount,
      viewerVoted,
      authorId: row.authorId,
      authorName: row.authorName,
      createdAt: row.createdAt.toISOString(),
    };
  } catch {
    return null;
  }
}
