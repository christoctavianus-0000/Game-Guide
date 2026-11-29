import { sql } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { getDb, isDatabaseConfigured } from '@/db';

export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ ok: true, database: 'json-fallback' });
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json({ ok: true, database: 'json-fallback' });
  }

  try {
    await db.execute(sql`select 1`);
    return NextResponse.json({ ok: true, database: 'connected' });
  } catch (err) {
    return NextResponse.json(
      { ok: false, database: 'error', message: err instanceof Error ? err.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
