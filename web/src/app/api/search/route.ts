import { NextResponse } from 'next/server';
import { searchEntities } from '@/lib/codex-data';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get('q') ?? '';
  const game = searchParams.get('game') ?? 'bd2';
  const kind = searchParams.get('kind') ?? 'all';
  const limitRaw = Number(searchParams.get('limit') ?? '24');
  const limit = Number.isFinite(limitRaw) ? limitRaw : 24;

  const result = await searchEntities({ game, kind, q, limit });
  return NextResponse.json(result);
}
