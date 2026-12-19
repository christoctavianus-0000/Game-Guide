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

  try {
    const result = await db.transaction(async (tx) => {
      const target = await tx
        .select({ id: builds.id, isPublic: builds.isPublic })
        .from(builds)
        .where(eq(builds.id, buildId))
        .limit(1);

      if (!target[0] || !target[0].isPublic) {
        return null;
      }

      const existing = await tx
        .select({ buildId: buildVotes.buildId })
        .from(buildVotes)
        .where(and(eq(buildVotes.userId, session.user.id), eq(buildVotes.buildId, buildId)))
        .limit(1);

      let voted = false;
      if (existing[0]) {
        await tx
          .delete(buildVotes)
          .where(and(eq(buildVotes.userId, session.user.id), eq(buildVotes.buildId, buildId)));
        voted = false;
      } else {
        await tx
          .insert(buildVotes)
          .values({
            userId: session.user.id,
            buildId,
          })
          .onConflictDoNothing();
        voted = true;
      }

      const countRows = await tx
        .select({ count: sql<number>`count(*)::int` })
        .from(buildVotes)
        .where(eq(buildVotes.buildId, buildId));

      const upvotesCount = countRows[0]?.count ?? 0;
      await tx
        .update(builds)
        .set({ upvotesCount, updatedAt: new Date() })
        .where(eq(builds.id, buildId));

      return { buildId, voted, upvotesCount };
    });

    if (!result) {
      return NextResponse.json({ error: 'Build not found' }, { status: 404 });
    }

    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: 'Could not update vote' }, { status: 500 });
  }
}
