import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import { builds } from '@/db/schema';
import { getDigimonCards, getPublicDigimonDecks, type DigimonDeckEntry } from '@/lib/digimon-data';
import { getServerSession } from '@/lib/session';

export async function GET() {
  const session = await getServerSession();
  const decks = await getPublicDigimonDecks(session?.user?.id ?? null);
  return NextResponse.json({ decks });
}

export async function POST(request: Request) {
  const session = await getServerSession();
  if (!session?.user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json({ error: 'Database unavailable' }, { status: 503 });
  }

  const body = (await request.json().catch(() => null)) as {
    title?: unknown;
    description?: unknown;
    partner?: unknown;
    entries?: unknown;
  } | null;

  const title = typeof body?.title === 'string' ? body.title.trim() : '';
  const description = typeof body?.description === 'string' ? body.description.trim() : '';
  const partner = typeof body?.partner === 'string' ? body.partner.trim().slice(0, 80) : '';
  const rawEntries = Array.isArray(body?.entries) ? (body.entries as Record<string, unknown>[]) : [];

  if (title.length < 3 || title.length > 100) {
    return NextResponse.json({ error: 'Deck title must be 3–100 characters' }, { status: 400 });
  }

  if (rawEntries.length === 0 || rawEntries.length > 30) {
    return NextResponse.json(
      { error: 'Deck must include between 1 and 30 unique cards' },
      { status: 400 }
    );
  }

  const catalogCards = await getDigimonCards();
  const catalogBySlug = new Map(catalogCards.map((c) => [c.slug, c]));

  const entries: DigimonDeckEntry[] = [];
  const seenSlugs = new Set<string>();
  let totalCards = 0;

  for (const item of rawEntries) {
    const slug = typeof item?.slug === 'string' ? item.slug.trim() : '';
    const count = Number(item?.count);

    if (!slug || seenSlugs.has(slug)) {
      return NextResponse.json({ error: 'Invalid or duplicate card entry in deck' }, { status: 400 });
    }
    const catalogCard = catalogBySlug.get(slug);
    if (!catalogCard) {
      return NextResponse.json({ error: `Unknown card "${slug}" in deck` }, { status: 400 });
    }
    if (!Number.isInteger(count) || count < 1 || count > 4) {
      return NextResponse.json(
        { error: `Card "${catalogCard.name}" count must be between 1 and 4 copies` },
        { status: 400 }
      );
    }

    const safeImagePath = catalogCard.imagePath.startsWith('/assets/digimon/cards/')
      ? catalogCard.imagePath
      : '';

    seenSlugs.add(slug);
    totalCards += count;
    entries.push({
      slug: catalogCard.slug,
      no: catalogCard.no,
      name: catalogCard.name,
      specialty: catalogCard.specialty,
      level: catalogCard.level,
      imagePath: safeImagePath,
      count,
    });
  }

  if (totalCards < 1 || totalCards > 30) {
    return NextResponse.json(
      { error: 'Total deck size cannot exceed 30 cards' },
      { status: 400 }
    );
  }

  const id = crypto.randomUUID();
  await db.insert(builds).values({
    id,
    userId: session.user.id,
    gameSlug: 'digimon',
    title,
    description: description.slice(0, 1000),
    payload: { partner: partner || undefined, entries },
    isPublic: true,
    upvotesCount: 0,
  });

  return NextResponse.json({ id, ok: true }, { status: 201 });
}
