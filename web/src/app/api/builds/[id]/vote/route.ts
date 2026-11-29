import { and, eq, sql } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import { buildVotes, builds } from '@/db/schema';
import { getServerSession } from '@/lib/session';

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession();
  if (!session?.user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json({ error: 'Database unavailable' }, { status: 503 });
  }

  const { id: buildId } = await context.params;
  if (!buildId) {
    return NextResponse.json({ error: 'Missing build id' }, { status: 400 });
  }

  const target = await db
    .select({ id: builds.id })
    .from(builds)
    .where(eq(builds.id, buildId))
    .limit(1);

  if (!target[0]) {
    return NextResponse.json({ error: 'Build not found' }, { status: 404 });
  }

  const existing = await db
    .select({ buildId: buildVotes.buildId })
    .from(buildVotes)
    .where(and(eq(buildVotes.userId, session.user.id), eq(buildVotes.buildId, buildId)))
    .limit(1);

  let voted = false;
  if (existing[0]) {
    await db
      .delete(buildVotes)
      .where(and(eq(buildVotes.userId, session.user.id), eq(buildVotes.buildId, buildId)));
    voted = false;
  } else {
    await db.insert(buildVotes).values({
      userId: session.user.id,
      buildId,
    });
    voted = true;
  }

  const countRows = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(buildVotes)
    .where(eq(buildVotes.buildId, buildId));

  const upvotesCount = countRows[0]?.count ?? 0;
  await db
    .update(builds)
    .set({ upvotesCount, updatedAt: new Date() })
    .where(eq(builds.id, buildId));

  return NextResponse.json({ buildId, voted, upvotesCount });
}
