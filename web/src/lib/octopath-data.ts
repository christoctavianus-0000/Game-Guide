import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { and, asc, desc, eq, inArray } from 'drizzle-orm';
import { getDb } from '@/db';
import { buildVotes, builds, entities, user } from '@/db/schema';

export interface OctopathCharacterSkill {
  name: string;
  type: string;
  cost: string;
  description: string;
  unmasterable?: boolean;
  other?: string;
}

export interface OctopathCharacterRecord {
  id: string;
  name: string;
  title?: string;
  job: string;
  weapons: string;
  unlock?: string;
  amity?: string[];
  skills: OctopathCharacterSkill[];
  portraitPath: string;
  spritePath: string;
  artworkPath?: string;
  jobIconPath?: string;
}

export interface OctopathJobRecord {
  id: string;
  name: string;
  weapons: string;
  skills: OctopathCharacterSkill[];
  jobIconPath?: string;
}

export interface OctopathSkillRecord {
  id: string;
  name: string;
  detail: string;
  category: string;
  subType?: string;
  icon?: string;
  sp?: number | string | null;
  target?: string;
  turns?: string;
  ratios?: number[];
  hits?: number[];
  ailments?: { name: string; value?: string; efficacy?: string }[];
}

export interface OctopathEquipmentRecord {
  id: string;
  recordType?: string;
  kind: string;
  name: string;
  type: string;
  icon?: string;
  iconPath?: string;
  stats?: Record<string, number>;
  effect?: string;
  source?: string;
  cost?: string;
  costValue?: number | null;
}

export interface OctopathEnemyRecord {
  id: string;
  name: string;
  area?: string;
  subArea?: string;
  type: string;
  shields?: number | null;
  weaknesses?: string[];
  weakness?: string;
  level?: number | string | null;
  hp?: number | string | null;
  patk?: number | null;
  pdef?: number | null;
  matk?: number | null;
  mdef?: number | null;
  speed?: number | null;
  exp?: number | null;
  jp?: number | null;
  leaves?: number | null;
  steal?: string;
  drop?: string;
  immunities?: string;
  skills?: { name: string; type?: string }[];
}

export interface OctopathShopItemRecord {
  id: string;
  name: string;
  price?: number | null;
  type?: string;
  rarity?: string;
  location?: string;
  source?: string;
}

export interface OctopathShopRecord {
  id: string;
  location: string;
  items: OctopathShopItemRecord[];
}

export interface OctopathNpcRecord {
  id: string;
  name: string;
  area?: string;
  subArea?: string;
  type: string;
  level?: number | null;
  levelText?: string;
  inquire?: string;
  invite?: string;
  inviteDesc?: string;
  inviteFacility?: string;
  required?: string;
  danger?: number | string | null;
  strength?: string;
  helperSkill?: string;
  helperType?: string;
  uses?: string;
  helperDesc?: string;
  items?: string[];
  weaknesses?: string[];
  shields?: number | null;
  hp?: number | null;
  exp?: number | null;
  jp?: number | null;
  leaf?: number | null;
  obtain?: string;
  drop?: string;
  note?: string;
}

export interface OctopathStats {
  characters: number;
  jobs: number;
  skills: number;
  equipment: number;
  enemies: number;
  shops: number;
  npcs: number;
  source: 'postgres' | 'json-fallback';
}

export interface OctopathPartySlot {
  traveler: string;
  role: string;
  subSkill: string;
  notes?: string;
}

export interface PublicOctopathBuildView {
  id: string;
  title: string;
  description: string;
  focusBoss?: string;
  members: OctopathPartySlot[];
  upvotesCount: number;
  viewerVoted: boolean;
  authorId: string;
  authorName: string;
  createdAt: string;
}

export interface OctopathCrossLinks {
  equipByName: Record<string, { id: string; name: string; type: string }>;
  shopsByItem: Record<string, string[]>;
  npcsByItem: Record<string, { name: string; area: string }[]>;
}

const OCTOPATH_DIR = path.resolve(process.cwd(), '..', 'Octopath Traveler 0');
const jsonCache = new Map<string, unknown>();

export function readOctopathJsonArray<T = Record<string, unknown>>(filename: string): T[] {
  const key = `json:${filename}`;
  if (jsonCache.has(key)) return jsonCache.get(key) as T[];
  const fullPath = path.join(OCTOPATH_DIR, filename);
  if (!fs.existsSync(fullPath)) return [];
  const raw = fs.readFileSync(fullPath, 'utf8').replace(/^\uFEFF/, '');
  const parsed = JSON.parse(raw);
  const arr = Array.isArray(parsed) ? parsed : [];
  jsonCache.set(key, arr);
  return arr as T[];
}

export function readOctopathJsConst<T = Record<string, unknown>>(
  filename: string,
  varName: string
): T | null {
  const key = `vm:${filename}:${varName}`;
  if (jsonCache.has(key)) return jsonCache.get(key) as T;
  const fullPath = path.join(OCTOPATH_DIR, filename);
  if (!fs.existsSync(fullPath)) return null;
  const raw = fs.readFileSync(fullPath, 'utf8').replace(/^\uFEFF/, '');
  const value = vm.runInNewContext(`${raw};\n${varName};`) as T;
  jsonCache.set(key, value);
  return value;
}

let charAssetFilesCache: Set<string> | null = null;
let jobAssetFilesCache: Set<string> | null = null;
let iconAssetFilesCache: Set<string> | null = null;

function listAssetSet(relDir: string): Set<string> {
  const dir = path.join(OCTOPATH_DIR, relDir);
  if (!fs.existsSync(dir)) return new Set();
  return new Set(fs.readdirSync(dir));
}

export function resolveOctopathJobIcon(jobName: string): string | undefined {
  if (!jobAssetFilesCache) jobAssetFilesCache = listAssetSet('assets/icons/jobs');
  const slug = jobName.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
  const candidate = `job_${slug}.png`;
  return jobAssetFilesCache.has(candidate) ? `/assets/octopath/jobs/${candidate}` : undefined;
}

export function normalizeOctopathCharacter(raw: Record<string, unknown>): OctopathCharacterRecord {
  if (!charAssetFilesCache) charAssetFilesCache = listAssetSet('assets/characters');
  const id = String(raw.id ?? '');
  const assetKey = id.replace(/-/g, '');
  const artworkFile = `${assetKey}_artwork.png`;
  const hasArtwork =
    typeof raw.artworkPath === 'string' && raw.artworkPath
      ? true
      : charAssetFilesCache.has(artworkFile);

  const job = String(raw.job ?? '');
  return {
    id,
    name: String(raw.name ?? ''),
    title: typeof raw.title === 'string' ? raw.title : undefined,
    job,
    weapons: String(raw.weapons ?? ''),
    unlock: typeof raw.unlock === 'string' ? raw.unlock : undefined,
    amity: Array.isArray(raw.amity) ? raw.amity.map(String) : undefined,
    skills: Array.isArray(raw.skills) ? (raw.skills as OctopathCharacterSkill[]) : [],
    portraitPath:
      typeof raw.portraitPath === 'string' && raw.portraitPath
        ? raw.portraitPath
        : `/assets/octopath/characters/${assetKey}_portrait.png`,
    spritePath:
      typeof raw.spritePath === 'string' && raw.spritePath
        ? raw.spritePath
        : `/assets/octopath/characters/${assetKey}_sprite.png`,
    artworkPath:
      typeof raw.artworkPath === 'string' && raw.artworkPath
        ? raw.artworkPath
        : hasArtwork
          ? `/assets/octopath/characters/${artworkFile}`
          : undefined,
    jobIconPath:
      typeof raw.jobIconPath === 'string' && raw.jobIconPath
        ? raw.jobIconPath
        : resolveOctopathJobIcon(job),
  };
}

export function normalizeOctopathEquipment(raw: Record<string, unknown>): OctopathEquipmentRecord {
  if (!iconAssetFilesCache) iconAssetFilesCache = listAssetSet('assets/icons');
  const icon = typeof raw.icon === 'string' ? raw.icon : '';
  const basename = icon ? path.basename(icon) : '';
  const iconPath =
    typeof raw.iconPath === 'string' && raw.iconPath
      ? raw.iconPath
      : basename && (iconAssetFilesCache.size === 0 || iconAssetFilesCache.has(basename))
        ? `/assets/octopath/icons/${basename}`
        : undefined;

  return {
    ...(raw as unknown as OctopathEquipmentRecord),
    iconPath,
  };
}

export function readFallbackOctopathCharacters(): OctopathCharacterRecord[] {
  const cd = readOctopathJsConst<{ characters?: Record<string, unknown>[] }>('characterData.js', 'characterData');
  return (cd?.characters ?? []).map(normalizeOctopathCharacter);
}

export function readFallbackOctopathJobs(): OctopathJobRecord[] {
  const cd = readOctopathJsConst<{ jobs?: Record<string, unknown>[] }>('characterData.js', 'characterData');
  return (cd?.jobs ?? []).map((j) => {
    const name = String(j.name ?? '');
    return {
      id: String(j.id ?? ''),
      name,
      weapons: String(j.weapons ?? ''),
      skills: Array.isArray(j.skills) ? (j.skills as OctopathCharacterSkill[]) : [],
      jobIconPath: resolveOctopathJobIcon(name),
    };
  });
}

export function readFallbackOctopathShops(): OctopathShopRecord[] {
  const sd = readOctopathJsConst<{
    wishvale?: OctopathShopItemRecord[];
    shops?: (OctopathShopRecord | null)[];
  }>('shopData.js', 'shopData');
  if (!sd) return [];
  const list: OctopathShopRecord[] = (sd.shops ?? []).filter((s): s is OctopathShopRecord => Boolean(s && s.id));
  if (Array.isArray(sd.wishvale) && sd.wishvale.length > 0) {
    list.unshift({
      id: 'wishvale-trading-post',
      location: 'Wishvale (Trading Post)',
      items: sd.wishvale,
    });
  }
  return list;
}

const pgCache = new Map<string, unknown[]>();

async function loadOctopathKind<T>(kind: string, fallbackLoader: () => T[]): Promise<T[]> {
  if (pgCache.has(kind)) return pgCache.get(kind) as T[];

  const db = getDb();
  if (db) {
    try {
      const rows = await db
        .select({ data: entities.data })
        .from(entities)
        .where(and(eq(entities.gameSlug, 'octopath'), eq(entities.kind, kind)))
        .orderBy(asc(entities.name));
      if (rows.length > 0) {
        const mapped = rows.map((r) => r.data as unknown as T);
        pgCache.set(kind, mapped);
        return mapped;
      }
    } catch {
      // Fallback cleanly
    }
  }

  return fallbackLoader();
}

export async function getOctopathStats(): Promise<OctopathStats> {
  const db = getDb();
  if (db) {
    try {
      const rows = await db
        .select({ kind: entities.kind })
        .from(entities)
        .where(eq(entities.gameSlug, 'octopath'));
      if (rows.length > 0) {
        const counts: Record<string, number> = {};
        for (const r of rows) counts[r.kind] = (counts[r.kind] ?? 0) + 1;
        return {
          characters: counts.character ?? 0,
          jobs: counts.job ?? 0,
          skills: counts.skill ?? 0,
          equipment: counts.equipment ?? 0,
          enemies: counts.enemy ?? 0,
          shops: counts.shop ?? 0,
          npcs: counts.npc ?? 0,
          source: 'postgres',
        };
      }
    } catch {
      // Fallback cleanly
    }
  }

  return {
    characters: readFallbackOctopathCharacters().length,
    jobs: readFallbackOctopathJobs().length,
    skills: readOctopathJsonArray('skillData.json').length,
    equipment: readOctopathJsonArray('equipmentData.json').length,
    enemies: readOctopathJsonArray('enemyData.json').length,
    shops: readFallbackOctopathShops().length,
    npcs: readOctopathJsonArray('npcData.json').length,
    source: 'json-fallback',
  };
}

export async function getOctopathCharacters(): Promise<OctopathCharacterRecord[]> {
  const list = await loadOctopathKind<Record<string, unknown>>(
    'character',
    readFallbackOctopathCharacters as unknown as () => Record<string, unknown>[]
  );
  return list.map(normalizeOctopathCharacter);
}

export async function getOctopathCharacterBySlug(
  slug: string
): Promise<OctopathCharacterRecord | null> {
  const all = await getOctopathCharacters();
  return all.find((c) => c.id === slug) ?? null;
}

export async function getOctopathJobs(): Promise<OctopathJobRecord[]> {
  return loadOctopathKind<OctopathJobRecord>('job', readFallbackOctopathJobs);
}

export async function getOctopathSkills(): Promise<OctopathSkillRecord[]> {
  const list = await loadOctopathKind<OctopathSkillRecord>('skill', () =>
    readOctopathJsonArray<OctopathSkillRecord>('skillData.json')
  );
  return list.sort((a, b) => a.name.localeCompare(b.name));
}

export async function getOctopathEquipment(): Promise<OctopathEquipmentRecord[]> {
  const list = await loadOctopathKind<Record<string, unknown>>('equipment', () =>
    readOctopathJsonArray<Record<string, unknown>>('equipmentData.json')
  );
  return list.map(normalizeOctopathEquipment).sort((a, b) => a.name.localeCompare(b.name));
}

export async function getOctopathEnemies(): Promise<OctopathEnemyRecord[]> {
  const list = await loadOctopathKind<OctopathEnemyRecord>('enemy', () =>
    readOctopathJsonArray<OctopathEnemyRecord>('enemyData.json')
  );
  return list.sort((a, b) => (Number(a.level) || 0) - (Number(b.level) || 0) || a.name.localeCompare(b.name));
}

export async function getOctopathShops(): Promise<OctopathShopRecord[]> {
  return loadOctopathKind<OctopathShopRecord>('shop', readFallbackOctopathShops);
}

export async function getOctopathNpcs(): Promise<OctopathNpcRecord[]> {
  const list = await loadOctopathKind<OctopathNpcRecord>('npc', () =>
    readOctopathJsonArray<OctopathNpcRecord>('npcData.json')
  );
  return list.sort((a, b) => a.name.localeCompare(b.name));
}

export function buildOctopathItemCrossLinks(
  equipment: OctopathEquipmentRecord[],
  shops: OctopathShopRecord[],
  npcs: OctopathNpcRecord[]
): OctopathCrossLinks {
  const equipByName: Record<string, { id: string; name: string; type: string }> = {};
  for (const eqItem of equipment) {
    const key = eqItem.name.trim().toLowerCase();
    if (key && !equipByName[key]) {
      equipByName[key] = { id: eqItem.id, name: eqItem.name, type: eqItem.type };
    }
  }

  const shopsByItem: Record<string, string[]> = {};
  for (const shop of shops) {
    for (const item of shop.items ?? []) {
      const key = item.name?.trim().toLowerCase();
      if (!key) continue;
      if (!shopsByItem[key]) shopsByItem[key] = [];
      if (!shopsByItem[key].includes(shop.location)) {
        shopsByItem[key].push(shop.location);
      }
    }
  }

  const npcsByItem: Record<string, { name: string; area: string }[]> = {};
  for (const npc of npcs) {
    const rawItems = [
      ...(Array.isArray(npc.items) ? npc.items : []),
      ...(npc.obtain ? [npc.obtain] : []),
    ];
    for (const rawName of rawItems) {
      const clean = String(rawName ?? '')
        .replace(/\s*\(\d+%?\).*$/, '')
        .replace(/\s*x\d+$/i, '')
        .trim();
      const key = clean.toLowerCase();
      if (!key) continue;
      if (!npcsByItem[key]) npcsByItem[key] = [];
      if (
        npcsByItem[key].length < 4 &&
        !npcsByItem[key].some((entry) => entry.name === npc.name)
      ) {
        npcsByItem[key].push({
          name: npc.name,
          area: npc.subArea ? `${npc.area ?? ''} · ${npc.subArea}`.trim() : String(npc.area ?? 'Orsterra'),
        });
      }
    }
  }

  return { equipByName, shopsByItem, npcsByItem };
}

export async function getPublicOctopathBuilds(
  viewerUserId?: string | null
): Promise<PublicOctopathBuildView[]> {
  const db = getDb();
  if (!db) return [];

  try {
    const rows = await db
      .select({
        id: builds.id,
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
      .where(and(eq(builds.gameSlug, 'octopath'), eq(builds.isPublic, true)))
      .orderBy(desc(builds.upvotesCount), desc(builds.createdAt))
      .limit(50);

    let votedSet = new Set<string>();
    if (viewerUserId && rows.length > 0) {
      const votes = await db
        .select({ buildId: buildVotes.buildId })
        .from(buildVotes)
        .where(
          and(
            eq(buildVotes.userId, viewerUserId),
            inArray(
              buildVotes.buildId,
              rows.map((r) => r.id)
            )
          )
        );
      votedSet = new Set(votes.map((v) => v.buildId));
    }

    return rows.map((r) => {
      const payload = (r.payload ?? {}) as { focusBoss?: string; members?: OctopathPartySlot[] };
      return {
        id: r.id,
        title: r.title,
        description: r.description,
        focusBoss: payload.focusBoss,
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

export async function getOctopathBuildById(
  id: string,
  viewerUserId?: string | null
): Promise<PublicOctopathBuildView | null> {
  const db = getDb();
  if (!db) return null;

  try {
    const rows = await db
      .select({
        id: builds.id,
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
      .where(and(eq(builds.id, id), eq(builds.gameSlug, 'octopath')))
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

    const payload = (row.payload ?? {}) as { focusBoss?: string; members?: OctopathPartySlot[] };
    return {
      id: row.id,
      title: row.title,
      description: row.description,
      focusBoss: payload.focusBoss,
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
