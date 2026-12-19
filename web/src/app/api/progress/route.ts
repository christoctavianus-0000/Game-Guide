import crypto from 'node:crypto';
import { and, eq, sql } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import { userProgress } from '@/db/schema';
import { getServerSession } from '@/lib/session';

const ALLOWED_GAMES = new Set(['bd2', 'digimon', 'octopath']);

export async function GET(request: Request) {
  const session = await getServerSession();
  const { searchParams } = new URL(request.url);
  const game = (searchParams.get('game') || 'bd2').trim();
  const key = (searchParams.get('key') || 'quests_done').trim();

  if (!ALLOWED_GAMES.has(game) || !key || key.length > 100) {
    return NextResponse.json({ error: 'Invalid game or progress key' }, { status: 400 });
  }

  if (!session?.user) {
    return NextResponse.json({ state: null, authenticated: false });
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json({ state: null, authenticated: false });
  }

  try {
    const rows = await db
      .select({ state: userProgress.state })
      .from(userProgress)
      .where(
        and(
          eq(userProgress.userId, session.user.id),
          eq(userProgress.gameSlug, game),
          eq(userProgress.progressKey, key)
        )
      )
      .limit(1);

    return NextResponse.json({
      state: rows[0]?.state ?? {},
      authenticated: true,
    });
  } catch {
    return NextResponse.json({ error: 'Could not load progress' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const session = await getServerSession();
  if (!session?.user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json({ error: 'Database unavailable' }, { status: 503 });
  }

  const body = (await request.json().catch(() => null)) as {
    gameSlug?: unknown;
    progressKey?: unknown;
    state?: unknown;
  } | null;

  const gameSlug = typeof body?.gameSlug === 'string' ? body.gameSlug.trim() : 'bd2';
  const progressKey = typeof body?.progressKey === 'string' ? body.progressKey.trim() : '';
  const state =
    body?.state && typeof body.state === 'object' && !Array.isArray(body.state)
      ? (body.state as Record<string, unknown>)
      : null;

  if (!ALLOWED_GAMES.has(gameSlug)) {
    return NextResponse.json({ error: 'Invalid gameSlug' }, { status: 400 });
  }

  if (!progressKey || progressKey.length > 100 || !state) {
    return NextResponse.json({ error: 'Invalid progressKey or state object' }, { status: 400 });
  }

  try {
    await db
      .insert(userProgress)
      .values({
        id: crypto.randomUUID(),
        userId: session.user.id,
        gameSlug,
        progressKey,
        state,
      })
      .onConflictDoUpdate({
        target: [userProgress.userId, userProgress.gameSlug, userProgress.progressKey],
        set: {
          state: sql`excluded.state`,
          updatedAt: new Date(),
        },
      });

    return NextResponse.json({ ok: true, gameSlug, progressKey, state });
  } catch {
    return NextResponse.json({ error: 'Could not save progress' }, { status: 500 });
  }
}
