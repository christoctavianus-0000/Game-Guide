import postgres from 'postgres';
import { drizzle, type PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import * as schema from './schema';

type DbInstance = PostgresJsDatabase<typeof schema>;

const globalForDb = globalThis as unknown as {
  __gameGuideSql?: ReturnType<typeof postgres>;
  __gameGuideDb?: DbInstance;
};

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0);
}

export function getDb(): DbInstance | null {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) return null;

  if (!globalForDb.__gameGuideDb) {
    const client = postgres(url, {
      max: 5,
      prepare: false, // Safe for Neon / PgBouncer transaction poolers
    });
    globalForDb.__gameGuideSql = client;
    globalForDb.__gameGuideDb = drizzle(client, { schema });
  }

  return globalForDb.__gameGuideDb;
}

export async function closeDb(): Promise<void> {
  if (globalForDb.__gameGuideSql) {
    await globalForDb.__gameGuideSql.end({ timeout: 3 });
    globalForDb.__gameGuideSql = undefined;
    globalForDb.__gameGuideDb = undefined;
  }
}
