import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import { builds } from '@/db/schema';
import { getPublicOctopathBuilds, type OctopathPartySlot } from '@/lib/octopath-data';
import { getServerSession } from '@/lib/session';

export async function GET() {
  const session = await getServerSession();
  const list = await getPublicOctopathBuilds(session?.user?.id ?? null);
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
    focusBoss?: unknown;
    members?: unknown;
  } | null;

  const title = typeof body?.title === 'string' ? body.title.trim() : '';
  const description = typeof body?.description === 'string' ? body.description.trim() : '';
  const focusBoss = typeof body?.focusBoss === 'string' ? body.focusBoss.trim().slice(0, 100) : '';
  const rawMembers = Array.isArray(body?.members) ? (body.members as Record<string, unknown>[]) : [];

  if (title.length < 3 || title.length > 100) {
    return NextResponse.json({ error: 'Build title must be 3–100 characters' }, { status: 400 });
  }

  if (rawMembers.length < 1 || rawMembers.length > 8) {
    return NextResponse.json(
      { error: 'Octopath party build must include 1 to 8 travelers' },
      { status: 400 }
    );
  }

  const members: OctopathPartySlot[] = rawMembers.map((m) => ({
    traveler: typeof m?.traveler === 'string' ? m.traveler.trim().slice(0, 60) : '',
    role: typeof m?.role === 'string' ? m.role.trim().slice(0, 40) : '',
    subSkill: typeof m?.subSkill === 'string' ? m.subSkill.trim().slice(0, 100) : '',
    notes: typeof m?.notes === 'string' ? m.notes.trim().slice(0, 220) : '',
  }));

  if (members.some((m) => !m.traveler)) {
    return NextResponse.json({ error: 'Every party slot must specify a Traveler' }, { status: 400 });
  }

  const id = crypto.randomUUID();
  await db.insert(builds).values({
    id,
    userId: session.user.id,
    gameSlug: 'octopath',
    title,
    description: description.slice(0, 1000),
    payload: { focusBoss: focusBoss || undefined, members },
    isPublic: true,
    upvotesCount: 0,
  });

  return NextResponse.json({ id, ok: true }, { status: 201 });
}
