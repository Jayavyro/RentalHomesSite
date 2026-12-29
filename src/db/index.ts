import { drizzle, PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";

const globalForDb = globalThis as unknown as { __mariettaDb?: PostgresJsDatabase };

export function getDb(): PostgresJsDatabase {
  if (!globalForDb.__mariettaDb) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set.");
    // Supabase's transaction pooler does not support prepared statements.
    const client = postgres(url, {
      prepare: false,
      max: Number(process.env.DATABASE_POOL_MAX) || 5,
      connect_timeout: 10,
      idle_timeout: 20,
    });
    globalForDb.__mariettaDb = drizzle(client);
  }
  return globalForDb.__mariettaDb;
}
