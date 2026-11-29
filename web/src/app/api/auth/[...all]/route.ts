import { toNextJsHandler } from 'better-auth/next-js';
import { NextResponse } from 'next/server';
import { getAuth } from '@/lib/auth';

function notConfiguredResponse() {
  return NextResponse.json(
    { error: 'Auth requires DATABASE_URL to be configured in web/.env.local' },
    { status: 503 }
  );
}

export async function GET(request: Request) {
  const auth = getAuth();
  if (!auth) return notConfiguredResponse();
  return toNextJsHandler(auth).GET(request);
}

export async function POST(request: Request) {
  const auth = getAuth();
  if (!auth) return notConfiguredResponse();
  return toNextJsHandler(auth).POST(request);
}
