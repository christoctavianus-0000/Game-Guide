import { NextResponse } from 'next/server';
import { searchEntities } from '@/lib/codex-data';

const ALLOWED_GAMES = new Set(['bd2', 'digimon', 'octopath']);
const ALLOWED_KINDS = new Set([
  'all',
  'job',
  'ability',
  'equipment',
  'enemy',
  'quest',
  'shop',
  'bnd_card',
  'card',
  'character',
  'skill',
  'npc',
]);
const MAX_QUERY_LENGTH = 100;

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const rawQ = searchParams.get('q') ?? '';
    const q = rawQ.trim().slice(0, MAX_QUERY_LENGTH);
    const rawGame = (searchParams.get('game') ?? 'bd2').trim().toLowerCase();
    const rawKind = (searchParams.get('kind') ?? 'all').trim().toLowerCase();
    const game = ALLOWED_GAMES.has(rawGame) ? rawGame : 'bd2';
    const kind = ALLOWED_KINDS.has(rawKind) ? rawKind : 'all';
    const limitRaw = Number(searchParams.get('limit') ?? '24');
    const limit = Number.isFinite(limitRaw) ? Math.min(Math.max(Math.trunc(limitRaw), 1), 60) : 24;

    const result = await searchEntities({ game, kind, q, limit });
    return NextResponse.json(result, {
      headers: {
        'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
      },
    });
  } catch {
    return NextResponse.json({ error: 'Search temporarily unavailable' }, { status: 500 });
  }
}
