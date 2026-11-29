import fs from 'node:fs';
import path from 'node:path';
import { sql } from 'drizzle-orm';
import { closeDb, getDb } from '../src/db';
import { entities, games } from '../src/db/schema';

for (const envFile of ['.env.local', '.env']) {
  const fullPath = path.resolve(process.cwd(), envFile);
  if (fs.existsSync(fullPath) && typeof process.loadEnvFile === 'function') {
    process.loadEnvFile(fullPath);
  }
}

type AnyRecord = Record<string, unknown>;

const BD2_SOURCE_DIR = path.resolve(process.cwd(), '..', 'Bravely Default 2');

function readJsonArray(filename: string): AnyRecord[] {
  const fullPath = path.join(BD2_SOURCE_DIR, filename);
  if (!fs.existsSync(fullPath)) {
    throw new Error(`Missing source JSON file: ${fullPath}`);
  }
  const parsed = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
  if (!Array.isArray(parsed)) {
    throw new Error(`Expected array in ${filename}`);
  }
  return parsed as AnyRecord[];
}

function asString(v: unknown, fallback = ''): string {
  if (v === null || v === undefined) return fallback;
  return String(v).trim();
}

function asStringList(v: unknown): string[] {
  return Array.isArray(v) ? v.map((item) => asString(item)).filter(Boolean) : [];
}

function joinTokens(parts: unknown[]): string {
  return parts
    .flatMap((part) => (Array.isArray(part) ? part : [part]))
    .map((part) => asString(part))
    .filter(Boolean)
    .join(' ');
}

export interface SeedEntityRow {
  id: string;
  gameSlug: string;
  kind: string;
  slug: string;
  name: string;
  category: string;
  summary: string;
  searchText: string;
  data: AnyRecord;
}

export function buildBd2Entities(): SeedEntityRow[] {
  const jobs = readJsonArray('jobData.json');
  const abilities = readJsonArray('abilityData.json');
  const equipment = readJsonArray('equipmentData.json');
  const enemies = readJsonArray('enemyData.json');
  const quests = readJsonArray('questData.json');
  const shops = readJsonArray('shopData.json');
  const bndCards = readJsonArray('bndCardData.json');
  const bndOpponents = readJsonArray('bndOpponentData.json');

  const rows: SeedEntityRow[] = [];

  for (const job of jobs) {
    const slug = asString(job.id);
    const name = asString(job.name);
    rows.push({
      id: `bd2:job:${slug}`,
      gameSlug: 'bd2',
      kind: 'job',
      slug,
      name,
      category: asString(job.role, 'Job'),
      summary: asString(job.description) || `${asString(job.role)} · ${asString(job.unlockChapter)}`,
      searchText: joinTokens([
        name,
        job.jpName,
        job.romaji,
        job.role,
        job.asteriskHolder,
        job.unlockChapter,
        job.unlockLocation,
        job.specialties,
        job.description,
      ]),
      data: job,
    });
  }

  for (const ab of abilities) {
    const slug = asString(ab.id);
    const name = asString(ab.name);
    rows.push({
      id: `bd2:ability:${slug}`,
      gameSlug: 'bd2',
      kind: 'ability',
      slug,
      name,
      category: asString(ab.type, 'Command'),
      summary: `${asString(ab.job)} Lv.${asString(ab.level)} · ${asString(ab.cost || 'Free')} — ${asString(ab.effect || ab.description)}`,
      searchText: joinTokens([name, ab.job, ab.jobId, ab.type, ab.category, ab.cost, ab.effect, ab.description]),
      data: ab,
    });
  }

  for (const item of equipment) {
    const slug = asString(item.id);
    const name = asString(item.name);
    rows.push({
      id: `bd2:equipment:${slug}`,
      gameSlug: 'bd2',
      kind: 'equipment',
      slug,
      name,
      category: asString(item.category, 'Equipment'),
      summary: `${asString(item.subCategory || item.subtype || item.category)} — ${asString(item.effect || item.description)}`,
      searchText: joinTokens([name, item.category, item.subCategory, item.subtype, item.acquire, item.source, item.effect, item.description]),
      data: item,
    });
  }

  for (const enemy of enemies) {
    const slug = asString(enemy.id);
    const name = asString(enemy.name);
    const spawnCoords = enemy.spawnCoords as AnyRecord | undefined;
    rows.push({
      id: `bd2:enemy:${slug}`,
      gameSlug: 'bd2',
      kind: 'enemy',
      slug,
      name,
      category: asString(enemy.classification, 'Monster'),
      summary: `${asString(enemy.classification)} · Lv.${asString(enemy.level)} · HP ${asString(enemy.hp, '—')} · ${asString(enemy.location)}`,
      searchText: joinTokens([
        name,
        enemy.classification,
        enemy.family,
        enemy.chapter,
        enemy.location,
        spawnCoords?.region,
        spawnCoords?.sector,
        spawnCoords?.landmark,
        spawnCoords?.directions,
        enemy.weaknesses,
        enemy.drops,
        enemy.steals,
        enemy.notes,
      ]),
      data: enemy,
    });
  }

  for (const quest of quests) {
    const slug = asString(quest.id);
    const name = asString(quest.name);
    rows.push({
      id: `bd2:quest:${slug}`,
      gameSlug: 'bd2',
      kind: 'quest',
      slug,
      name,
      category: asString(quest.chapter, 'Sidequest'),
      summary: `${asString(quest.chapter)} · ${asString(quest.location)} · Reward: ${asString(quest.reward || quest.rewards)}`,
      searchText: joinTokens([name, quest.number, quest.chapter, quest.location, quest.client, quest.reward, quest.rewards, quest.objective]),
      data: quest,
    });
  }

  for (const shop of shops) {
    const slug = asString(shop.id);
    const name = asString(shop.name || shop.town);
    const invNames = Array.isArray(shop.inventory)
      ? (shop.inventory as AnyRecord[]).map((entry) => asString(entry.name))
      : [];
    rows.push({
      id: `bd2:shop:${slug}`,
      gameSlug: 'bd2',
      kind: 'shop',
      slug,
      name,
      category: asString(shop.chapter, 'Market'),
      summary: `${asString(shop.town)} (${asString(shop.region)}) · ${asStringList(invNames).length} items`,
      searchText: joinTokens([name, shop.town, shop.region, shop.chapter, shop.description, invNames]),
      data: shop,
    });
  }

  for (const card of bndCards) {
    const slug = asString(card.id);
    const name = asString(card.name);
    rows.push({
      id: `bd2:bnd_card:${slug}`,
      gameSlug: 'bd2',
      kind: 'bnd_card',
      slug,
      name,
      category: asString(card.classification, 'Monster'),
      summary: `★${asString(card.tier, '1')} ${asString(card.classification)} (${asString(card.family)}) — ${asString(card.effect)}`,
      searchText: joinTokens([name, card.index, card.classification, card.family, card.effect, card.opponent, card.region, card.rank]),
      data: card,
    });
  }

  for (const opp of bndOpponents) {
    const slug = asString(opp.id);
    const name = asString(opp.name);
    rows.push({
      id: `bd2:bnd_opponent:${slug}`,
      gameSlug: 'bd2',
      kind: 'bnd_opponent',
      slug,
      name,
      category: asString(opp.rank, 'Rank C'),
      summary: `${asString(opp.region)} (${asString(opp.location)}) — ${asString(opp.deckTheme)}`,
      searchText: joinTokens([name, opp.region, opp.location, opp.rank, opp.deckTheme, opp.signatureCards, opp.rewardCards, opp.strategyTip]),
      data: opp,
    });
  }

  const seen = new Set<string>();
  for (const row of rows) {
    if (!row.slug || !row.name) {
      throw new Error(`Invalid row missing slug/name: ${JSON.stringify(row)}`);
    }
    if (seen.has(row.id)) {
      throw new Error(`Duplicate entity ID generated: ${row.id}`);
    }
    seen.add(row.id);
  }

  return rows;
}

function summarizeByKind(rows: SeedEntityRow[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const row of rows) {
    counts[row.kind] = (counts[row.kind] ?? 0) + 1;
  }
  return counts;
}

async function main() {
  const dryRun = process.argv.includes('--dry-run') || process.argv.includes('--check');
  const rows = buildBd2Entities();
  const counts = summarizeByKind(rows);

  if (dryRun) {
    console.log(`Dry run OK — ${rows.length} Bravely Default II entities ready:`);
    console.table(counts);
    return;
  }

  const db = getDb();
  if (!db) {
    console.error('DATABASE_URL is not set. Add it to web/.env.local or run with --dry-run.');
    process.exit(1);
  }

  await db
    .insert(games)
    .values({
      slug: 'bd2',
      title: 'Bravely Default II',
      tagline: 'Asterisk Jobs, Abilities, Equipment, Bestiary, Side Quests, Shops & B \'n\' D Cards',
      themeKey: 'crystal-asterisk',
      meta: { counts, maxJobLevel: 15 },
    })
    .onConflictDoUpdate({
      target: games.slug,
      set: {
        title: sql`excluded.title`,
        tagline: sql`excluded.tagline`,
        themeKey: sql`excluded.theme_key`,
        meta: sql`excluded.meta`,
        updatedAt: new Date(),
      },
    });

  const BATCH_SIZE = 100;
  for (let i = 0; i < rows.length; i += BATCH_SIZE) {
    const batch = rows.slice(i, i + BATCH_SIZE);
    await db
      .insert(entities)
      .values(batch)
      .onConflictDoUpdate({
        target: entities.id,
        set: {
          name: sql`excluded.name`,
          category: sql`excluded.category`,
          summary: sql`excluded.summary`,
          searchText: sql`excluded.search_text`,
          data: sql`excluded.data`,
          updatedAt: new Date(),
        },
      });
  }

  console.log(`Seeded ${rows.length} Bravely Default II entities into PostgreSQL.`);
  console.table(counts);
  await closeDb();
}

const isCli = process.argv[1] && path.resolve(process.argv[1]).endsWith('seed-bd2.ts');
if (isCli) {
  main().catch(async (err) => {
    console.error(err);
    await closeDb();
    process.exit(1);
  });
}
