import crypto from 'node:crypto';
import { and, eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import { userBookmarks, entities } from '@/db/schema';
import { getServerSession } from '@/lib/session';

export async function GET() {
  const session = await getServerSession();
  if (!session?.user) {
    return NextResponse.json({ ids: [], authenticated: false });
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ids: [], authenticated: false });
  }

  try {
    const rows = await db
      .select({ entityId: userBookmarks.entityId })
      .from(userBookmarks)
      .where(eq(userBookmarks.userId, session.user.id));

    return NextResponse.json({
      ids: rows.map((r) => r.entityId),
      authenticated: true,
    });
  } catch {
    return NextResponse.json({ error: 'Could not load bookmarks' }, { status: 500 });
  }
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

  const body = (await request.json().catch(() => null)) as { entityId?: unknown } | null;
  const entityId = typeof body?.entityId === 'string' ? body.entityId.trim() : '';
  if (!entityId || entityId.length > 200) {
    return NextResponse.json({ error: 'Missing or invalid entityId' }, { status: 400 });
  }

  try {
    const existing = await db
      .select({ id: userBookmarks.id })
      .from(userBookmarks)
      .where(and(eq(userBookmarks.userId, session.user.id), eq(userBookmarks.entityId, entityId)))
      .limit(1);

    if (existing[0]) {
      await db.delete(userBookmarks).where(eq(userBookmarks.id, existing[0].id));
      return NextResponse.json({ bookmarked: false, entityId });
    }

    const target = await db
      .select({ id: entities.id })
      .from(entities)
      .where(eq(entities.id, entityId))
      .limit(1);

    if (!target[0]) {
      return NextResponse.json({ error: 'Entity not found' }, { status: 404 });
    }

    await db
      .insert(userBookmarks)
      .values({
        id: crypto.randomUUID(),
        userId: session.user.id,
        entityId,
      })
      .onConflictDoNothing();

    return NextResponse.json({ bookmarked: true, entityId });
  } catch {
    return NextResponse.json({ error: 'Could not update bookmark' }, { status: 500 });
  }
}
