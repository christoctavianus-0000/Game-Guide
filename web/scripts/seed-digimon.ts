import fs from 'node:fs';
import path from 'node:path';
import { sql } from 'drizzle-orm';
import { closeDb, getDb } from '../src/db';
import { entities, games } from '../src/db/schema';
import { normalizeDigimonCard } from '../src/lib/digimon-fusion';

for (const envFile of ['.env.local', '.env']) {
  const fullPath = path.resolve(process.cwd(), envFile);
  if (fs.existsSync(fullPath) && typeof process.loadEnvFile === 'function') {
    process.loadEnvFile(fullPath);
  }
}

export interface DigimonSeedRow {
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

const DIGIMON_SOURCE_DIR = path.resolve(process.cwd(), '..', 'Digimon Card Battle');

function joinTokens(parts: unknown[]): string {
  return parts
    .flatMap((part) => (Array.isArray(part) ? part : [part]))
    .map((part) => (part === null || part === undefined ? '' : String(part).trim()))
    .filter(Boolean)
    .join(' ');
}

export function buildDigimonEntities(): {
  rows: DigimonSeedRow[];
  bySpecialty: Record<string, number>;
  specialFusionsCount: number;
} {
  const cardsPath = path.join(DIGIMON_SOURCE_DIR, 'allCards.json');
  const fusionPath = path.join(DIGIMON_SOURCE_DIR, 'fusion_data.json');

  const rawCards = JSON.parse(fs.readFileSync(cardsPath, 'utf8')) as Record<string, unknown>[];
  const fusionData = JSON.parse(fs.readFileSync(fusionPath, 'utf8')) as Record<string, unknown>;

  const rows: DigimonSeedRow[] = [];
  const bySpecialty: Record<string, number> = {};

  for (const raw of rawCards) {
    const card = normalizeDigimonCard(raw);
    bySpecialty[card.specialty] = (bySpecialty[card.specialty] ?? 0) + 1;

    const summary =
      card.specialty === 'Option'
        ? `#${card.no} Option — ${card.effect || card.support || 'Option Card'}`
        : `#${card.no} Lv.${card.level} ${card.specialty} · HP ${card.hp || '—'} · DP ${card.dp || '—'} · Mat ${card.materialValue}`;

    rows.push({
      id: `digimon:card:${card.slug}`,
      gameSlug: 'digimon',
      kind: 'card',
      slug: card.slug,
      name: card.name,
      category: card.specialty,
      summary,
      searchText: joinTokens([
        card.no,
        card.name,
        card.level,
        card.specialty,
        card.circle,
        card.triangle,
        card.x,
        card.support,
        card.effect,
        `mat:${card.materialValue}`,
        `res:${card.resultValue}`,
      ]),
      data: card as unknown as Record<string, unknown>,
    });
  }

  const specialFusionsCount = Array.isArray(fusionData.special_fusions)
    ? fusionData.special_fusions.length
    : 0;

  rows.push({
    id: 'digimon:fusion_config:matrix',
    gameSlug: 'digimon',
    kind: 'fusion_config',
    slug: 'matrix',
    name: 'Digimon Fusion Matrix & Special Fusions',
    category: 'System',
    summary: `6×6 Elemental Color Matrix and ${specialFusionsCount} Special Fusion recipes`,
    searchText: 'fusion matrix special fusions table digimon',
    data: fusionData,
  });

  return { rows, bySpecialty, specialFusionsCount };
}

async function main() {
  const dryRun = process.argv.includes('--dry-run') || process.argv.includes('--check');
  const { rows, bySpecialty, specialFusionsCount } = buildDigimonEntities();

  if (dryRun) {
    console.log(`Dry run OK — ${rows.length} Digimon entities ready (${specialFusionsCount} special fusions):`);
    console.table(bySpecialty);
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
      slug: 'digimon',
      title: 'Digimon Digital Card Battle',
      tagline: '301 Playable Cards, PS1 Fusion Simulator & Shareable 30-Card Decks',
      themeKey: 'digivice-cyber',
      meta: {
        totalCards: rows.length - 1,
        specialFusions: specialFusionsCount,
        bySpecialty,
      },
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

  console.log(`Seeded ${rows.length} Digimon entities into PostgreSQL.`);
  console.table(bySpecialty);
  await closeDb();
}

const isCli = process.argv[1] && path.resolve(process.argv[1]).endsWith('seed-digimon.ts');
if (isCli) {
  main().catch(async (err) => {
    console.error(err);
    await closeDb();
    process.exit(1);
  });
}
