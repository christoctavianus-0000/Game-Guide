import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import { builds } from '@/db/schema';
import { getPublicBd2Builds, type PartyMemberSlot } from '@/lib/codex-data';
import { getServerSession } from '@/lib/session';

const CHARACTER_ORDER = ['Seth', 'Gloria', 'Elvis', 'Adelle'] as const;

export async function GET() {
  const session = await getServerSession();
  const list = await getPublicBd2Builds(session?.user?.id ?? null);
  return NextResponse.json({ builds: list });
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
    members?: unknown;
  } | null;

  const title = typeof body?.title === 'string' ? body.title.trim() : '';
  const description = typeof body?.description === 'string' ? body.description.trim() : '';
  const rawMembers = Array.isArray(body?.members) ? (body.members as Record<string, unknown>[]) : [];

  if (title.length < 3 || title.length > 100) {
    return NextResponse.json({ error: 'Build title must be 3–100 characters' }, { status: 400 });
  }

  if (rawMembers.length !== 4) {
    return NextResponse.json({ error: 'BD2 party build must include all 4 party members' }, { status: 400 });
  }

  const members: PartyMemberSlot[] = rawMembers.map((m, idx) => {
    const charName = CHARACTER_ORDER.includes(m?.character as (typeof CHARACTER_ORDER)[number])
      ? (m.character as PartyMemberSlot['character'])
      : CHARACTER_ORDER[idx];
    const mainJob = typeof m?.mainJob === 'string' ? m.mainJob.trim() : '';
    const subJob = typeof m?.subJob === 'string' ? m.subJob.trim() : '';
    const passives = Array.isArray(m?.passives)
      ? m.passives.map((p) => String(p).trim()).filter(Boolean).slice(0, 5)
      : [];
    const notes = typeof m?.notes === 'string' ? m.notes.trim().slice(0, 240) : '';
    return { character: charName, mainJob, subJob, passives, notes };
  });

  if (members.some((m) => !m.mainJob)) {
    return NextResponse.json({ error: 'Every party member requires a Main Job' }, { status: 400 });
  }

  const id = crypto.randomUUID();
  await db.insert(builds).values({
    id,
    userId: session.user.id,
    gameSlug: 'bd2',
    title,
    description: description.slice(0, 1000),
    payload: { members },
    isPublic: true,
    upvotesCount: 0,
  });

  return NextResponse.json({ id, ok: true }, { status: 201 });
}
