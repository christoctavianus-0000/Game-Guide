import crypto from 'node:crypto';
import { and, desc, eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import { builds, comments, entities, user } from '@/db/schema';
import { getServerSession } from '@/lib/session';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const targetType = (searchParams.get('targetType') || '').trim();
  const targetId = (searchParams.get('targetId') || '').trim();

  if ((targetType !== 'entity' && targetType !== 'build') || !targetId) {
    return NextResponse.json({ comments: [] });
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json({ comments: [] });
  }

  try {
    const rows = await db
      .select({
        id: comments.id,
        body: comments.body,
        createdAt: comments.createdAt,
        authorId: comments.userId,
        authorName: user.name,
      })
      .from(comments)
      .innerJoin(user, eq(comments.userId, user.id))
      .where(and(eq(comments.targetType, targetType), eq(comments.targetId, targetId)))
      .orderBy(desc(comments.createdAt))
      .limit(50);

    return NextResponse.json({
      comments: rows.map((r) => ({
        ...r,
        createdAt: r.createdAt.toISOString(),
      })),
    });
  } catch {
    return NextResponse.json({ error: 'Could not load comments' }, { status: 500 });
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

  const body = (await request.json().catch(() => null)) as {
    targetType?: unknown;
    targetId?: unknown;
    body?: unknown;
  } | null;

  const targetType = typeof body?.targetType === 'string' ? body.targetType.trim() : '';
  const targetId = typeof body?.targetId === 'string' ? body.targetId.trim() : '';
  const text = typeof body?.body === 'string' ? body.body.trim() : '';

  if ((targetType !== 'entity' && targetType !== 'build') || !targetId || targetId.length > 200) {
    return NextResponse.json({ error: 'Invalid comment target' }, { status: 400 });
  }
  if (text.length < 1 || text.length > 1000) {
    return NextResponse.json({ error: 'Comment must be 1–1000 characters' }, { status: 400 });
  }

  try {
    if (targetType === 'entity') {
      const target = await db
        .select({ id: entities.id })
        .from(entities)
        .where(eq(entities.id, targetId))
        .limit(1);
      if (!target[0]) {
        return NextResponse.json({ error: 'Target entity not found' }, { status: 404 });
      }
    } else {
      const target = await db
        .select({ id: builds.id, isPublic: builds.isPublic, userId: builds.userId })
        .from(builds)
        .where(eq(builds.id, targetId))
        .limit(1);
      if (!target[0] || (!target[0].isPublic && target[0].userId !== session.user.id)) {
        return NextResponse.json({ error: 'Target build not found' }, { status: 404 });
      }
    }

    const id = crypto.randomUUID();
    await db.insert(comments).values({
      id,
      userId: session.user.id,
      targetType,
      targetId,
      body: text,
    });

    return NextResponse.json(
      {
        comment: {
          id,
          body: text,
          authorId: session.user.id,
          authorName: session.user.name,
          createdAt: new Date().toISOString(),
        },
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: 'Could not post comment' }, { status: 500 });
  }
}
