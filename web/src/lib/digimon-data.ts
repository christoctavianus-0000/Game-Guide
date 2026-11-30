import fs from 'node:fs';
import path from 'node:path';
import { and, asc, desc, eq, inArray } from 'drizzle-orm';
import { getDb } from '@/db';
import { buildVotes, builds, entities, user } from '@/db/schema';
import {
  normalizeDigimonCard,
  type DigimonCardRecord,
  type DigimonFusionData,
} from './digimon-fusion';

export interface DigimonStats {
  totalCards: number;
  specialFusions: number;
  bySpecialty: Record<string, number>;
  source: 'postgres' | 'json-fallback';
}

export interface DigimonDeckEntry {
  slug: string;
  no: string;
  name: string;
  specialty: string;
  level: string;
  imagePath: string;
  count: number;
}

export interface PublicDigimonDeckView {
  id: string;
  title: string;
  description: string;
  partner?: string;
  entries: DigimonDeckEntry[];
  totalCards: number;
  upvotesCount: number;
  viewerVoted: boolean;
  authorId: string;
  authorName: string;
  createdAt: string;
}

const DIGIMON_DIR = path.resolve(process.cwd(), '..', 'Digimon Card Battle');
let cachedCards: DigimonCardRecord[] | null = null;
let cachedFusionData: DigimonFusionData | null = null;
let cachedFallbackCards: DigimonCardRecord[] | null = null;

function readFallbackCards(): DigimonCardRecord[] {
  if (cachedFallbackCards) return cachedFallbackCards;
  const fullPath = path.join(DIGIMON_DIR, 'allCards.json');
  if (!fs.existsSync(fullPath)) return [];
  const raw = JSON.parse(fs.readFileSync(fullPath, 'utf8')) as Record<string, unknown>[];
  cachedFallbackCards = raw.map(normalizeDigimonCard).sort((a, b) => a.no.localeCompare(b.no));
  return cachedFallbackCards;
}

function readFallbackFusionData(): DigimonFusionData {
  const fullPath = path.join(DIGIMON_DIR, 'fusion_data.json');
  if (!fs.existsSync(fullPath)) {
    return { fusion_table: {}, special_fusions: [] };
  }
  return JSON.parse(fs.readFileSync(fullPath, 'utf8')) as DigimonFusionData;
}

export async function getDigimonCards(): Promise<DigimonCardRecord[]> {
  if (cachedCards) return cachedCards;

  const db = getDb();
  if (db) {
    try {
      const rows = await db
        .select({ data: entities.data })
        .from(entities)
        .where(and(eq(entities.gameSlug, 'digimon'), eq(entities.kind, 'card')))
        .orderBy(asc(entities.slug));
      if (rows.length > 0) {
        cachedCards = rows
          .map((r) => normalizeDigimonCard(r.data))
          .sort((a, b) => a.no.localeCompare(b.no));
        return cachedCards;
      }
    } catch {
      // Fallback to JSON
    }
  }

  return readFallbackCards();
}

export async function getDigimonCardBySlug(slug: string): Promise<DigimonCardRecord | null> {
  const all = await getDigimonCards();
  return all.find((c) => c.slug === slug) ?? null;
}

export async function getDigimonFusionData(): Promise<DigimonFusionData> {
  if (cachedFusionData) return cachedFusionData;

  const db = getDb();
  if (db) {
    try {
      const rows = await db
        .select({ data: entities.data })
        .from(entities)
        .where(
          and(
            eq(entities.gameSlug, 'digimon'),
            eq(entities.kind, 'fusion_config'),
            eq(entities.slug, 'matrix')
          )
        )
        .limit(1);
      if (rows[0]?.data) {
        cachedFusionData = rows[0].data as unknown as DigimonFusionData;
        return cachedFusionData;
      }
    } catch {
      // Fallback
    }
  }

  cachedFusionData = readFallbackFusionData();
  return cachedFusionData;
}

export async function getDigimonStats(): Promise<DigimonStats> {
  const db = getDb();
  let source: 'postgres' | 'json-fallback' = 'json-fallback';
  let cards: DigimonCardRecord[] = [];

  if (db) {
    try {
      const rows = await db
        .select({ data: entities.data })
        .from(entities)
        .where(and(eq(entities.gameSlug, 'digimon'), eq(entities.kind, 'card')));
      if (rows.length > 0) {
        source = 'postgres';
        cards = rows.map((r) => normalizeDigimonCard(r.data));
      }
    } catch {
      // Fallback cleanly
    }
  }

  if (cards.length === 0) {
    cards = readFallbackCards();
  }

  const bySpecialty: Record<string, number> = {};
  for (const c of cards) {
    bySpecialty[c.specialty] = (bySpecialty[c.specialty] ?? 0) + 1;
  }

  const fusionData = await getDigimonFusionData();
  return {
    totalCards: cards.length,
    specialFusions: fusionData.special_fusions?.length ?? 0,
    bySpecialty,
    source,
  };
}

export async function getPublicDigimonDecks(
  viewerUserId?: string | null
): Promise<PublicDigimonDeckView[]> {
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
      .where(and(eq(builds.gameSlug, 'digimon'), eq(builds.isPublic, true)))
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
      const payload = (r.payload ?? {}) as { partner?: string; entries?: DigimonDeckEntry[] };
      const entries = Array.isArray(payload.entries) ? payload.entries : [];
      const totalCards = entries.reduce((sum, item) => sum + (Number(item.count) || 0), 0);
      return {
        id: r.id,
        title: r.title,
        description: r.description,
        partner: payload.partner,
        entries,
        totalCards,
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

export async function getDigimonDeckById(
  id: string,
  viewerUserId?: string | null
): Promise<PublicDigimonDeckView | null> {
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
      .where(and(eq(builds.id, id), eq(builds.gameSlug, 'digimon')))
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

    const payload = (row.payload ?? {}) as { partner?: string; entries?: DigimonDeckEntry[] };
    const entries = Array.isArray(payload.entries) ? payload.entries : [];
    const totalCards = entries.reduce((sum, item) => sum + (Number(item.count) || 0), 0);

    return {
      id: row.id,
      title: row.title,
      description: row.description,
      partner: payload.partner,
      entries,
      totalCards,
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
