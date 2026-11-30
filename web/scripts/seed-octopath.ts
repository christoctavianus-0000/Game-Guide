import fs from 'node:fs';
import path from 'node:path';
import { sql } from 'drizzle-orm';
import { closeDb, getDb } from '../src/db';
import { entities, games } from '../src/db/schema';
import {
  normalizeOctopathEquipment,
  readFallbackOctopathCharacters,
  readFallbackOctopathJobs,
  readFallbackOctopathShops,
  readOctopathJsonArray,
} from '../src/lib/octopath-data';

for (const envFile of ['.env.local', '.env']) {
  const fullPath = path.resolve(process.cwd(), envFile);
  if (fs.existsSync(fullPath) && typeof process.loadEnvFile === 'function') {
    process.loadEnvFile(fullPath);
  }
}

export interface OctopathSeedRow {
  id: string;
  gameSlug: string;
  kind: string;
  slug: string;
  name: string;
  category: string;
  summary: string;
  searchText: string;
  data: Record<string, unknown>;
}

function asString(v: unknown, fallback = ''): string {
  if (v === null || v === undefined) return fallback;
  return String(v).trim();
}

function joinTokens(parts: unknown[]): string {
  return parts
    .flatMap((part) => (Array.isArray(part) ? part : [part]))
    .map((part) => asString(part))
    .filter(Boolean)
    .join(' ');
}

export function buildOctopathEntities(): {
  rows: OctopathSeedRow[];
  counts: Record<string, number>;
} {
  const characters = readFallbackOctopathCharacters();
  const jobs = readFallbackOctopathJobs();
  const skills = readOctopathJsonArray<Record<string, unknown>>('skillData.json');
  const equipment = readOctopathJsonArray<Record<string, unknown>>('equipmentData.json').map(
    normalizeOctopathEquipment
  );
  const enemies = readOctopathJsonArray<Record<string, unknown>>('enemyData.json');
  const shops = readFallbackOctopathShops();
  const npcs = readOctopathJsonArray<Record<string, unknown>>('npcData.json');

  const rows: OctopathSeedRow[] = [];

  for (const c of characters) {
    const skillNames = c.skills.map((s) => s.name);
    rows.push({
      id: `octopath:character:${c.id}`,
      gameSlug: 'octopath',
      kind: 'character',
      slug: c.id,
      name: c.name,
      category: c.job || 'Traveler',
      summary: `${c.job} · ${c.weapons} — ${c.unlock ?? ''}`.trim(),
      searchText: joinTokens([c.name, c.title, c.job, c.weapons, c.unlock, skillNames]),
      data: c as unknown as Record<string, unknown>,
    });
  }

  for (const j of jobs) {
    rows.push({
      id: `octopath:job:${j.id}`,
      gameSlug: 'octopath',
      kind: 'job',
      slug: j.id,
      name: j.name,
      category: 'Protagonist Job',
      summary: `${j.weapons} · ${j.skills.length} skills`,
      searchText: joinTokens([j.name, j.weapons, j.skills.map((s) => s.name)]),
      data: j as unknown as Record<string, unknown>,
    });
  }

  for (const s of skills) {
    const slug = asString(s.id);
    const name = asString(s.name);
    rows.push({
      id: `octopath:skill:${slug}`,
      gameSlug: 'octopath',
      kind: 'skill',
      slug,
      name,
      category: asString(s.category, 'Skill'),
      summary: `${asString(s.category)}${s.sp ? ` · SP ${asString(s.sp)}` : ''} — ${asString(s.detail)}`,
      searchText: joinTokens([name, s.category, s.subType, s.target, s.detail]),
      data: s,
    });
  }

  for (const eqItem of equipment) {
    const slug = asString(eqItem.id);
    const name = asString(eqItem.name);
    rows.push({
      id: `octopath:equipment:${slug}`,
      gameSlug: 'octopath',
      kind: 'equipment',
      slug,
      name,
      category: asString(eqItem.type, eqItem.kind),
      summary: `${eqItem.kind} · ${eqItem.type}${eqItem.source ? ` · Source: ${eqItem.source}` : ''}`,
      searchText: joinTokens([name, eqItem.kind, eqItem.type, eqItem.effect, eqItem.source]),
      data: eqItem as unknown as Record<string, unknown>,
    });
  }

  for (const e of enemies) {
    const slug = asString(e.id);
    const name = asString(e.name);
    rows.push({
      id: `octopath:enemy:${slug}`,
      gameSlug: 'octopath',
      kind: 'enemy',
      slug,
      name,
      category: asString(e.type, 'Regular'),
      summary: `${asString(e.type)} · Lv.${asString(e.level, '—')} · Shields ${asString(e.shields, '—')} · ${asString(e.area)}`,
      searchText: joinTokens([
        name,
        e.type,
        e.area,
        e.subArea,
        e.weaknesses,
        e.steal,
        e.drop,
      ]),
      data: e,
    });
  }

  for (const sh of shops) {
    const itemNames = sh.items.map((it) => it.name);
    rows.push({
      id: `octopath:shop:${sh.id}`,
      gameSlug: 'octopath',
      kind: 'shop',
      slug: sh.id,
      name: sh.location,
      category: 'Town Shop',
      summary: `${sh.location} · ${sh.items.length} items`,
      searchText: joinTokens([sh.location, itemNames]),
      data: sh as unknown as Record<string, unknown>,
    });
  }

  for (const npc of npcs) {
    const slug = asString(npc.id);
    const name = asString(npc.name);
    rows.push({
      id: `octopath:npc:${slug}`,
      gameSlug: 'octopath',
      kind: 'npc',
      slug,
      name,
      category: asString(npc.type, 'Townsperson'),
      summary: `${asString(npc.type)} · ${asString(npc.area)}${npc.subArea ? ` (${asString(npc.subArea)})` : ''}`,
      searchText: joinTokens([
        name,
        npc.type,
        npc.area,
        npc.subArea,
        npc.inquire,
        npc.invite,
        npc.helperSkill,
        npc.items,
        npc.obtain,
      ]),
      data: npc,
    });
  }

  const seen = new Set<string>();
  const deduped: OctopathSeedRow[] = [];
  for (const row of rows) {
    if (!seen.has(row.id)) {
      seen.add(row.id);
      deduped.push(row);
    }
  }

  const counts: Record<string, number> = {};
  for (const row of deduped) counts[row.kind] = (counts[row.kind] ?? 0) + 1;

  return { rows: deduped, counts };
}

async function main() {
  const dryRun = process.argv.includes('--dry-run') || process.argv.includes('--check');
  const { rows, counts } = buildOctopathEntities();

  if (dryRun) {
    console.log(`Dry run OK — ${rows.length} Octopath entities ready:`);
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
      slug: 'octopath',
      title: 'Octopath Traveler 0',
      tagline: 'Travelers, 760 Skills, 610 Equipment, 760 Enemies, 22 Shops & 741 NPCs',
      themeKey: 'hd2d-amber',
      meta: { counts },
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

  console.log(`Seeded ${rows.length} Octopath Traveler 0 entities into PostgreSQL.`);
  console.table(counts);
  await closeDb();
}

const isCli = process.argv[1] && path.resolve(process.argv[1]).endsWith('seed-octopath.ts');
if (isCli) {
  main().catch(async (err) => {
    console.error(err);
    await closeDb();
    process.exit(1);
  });
}
