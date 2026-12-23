// ── A throwaway database for tests ────────────────────────
// Real Postgres running inside this process, in memory only. Gone when the test ends.
import { PGlite } from "@electric-sql/pglite";                           // Postgres in the process
import { drizzle } from "drizzle-orm/pglite";                            // same query builder as the app
import { migrate } from "drizzle-orm/pglite/migrator";                   // runs our real migrations
import type { Db } from "../db/index";                                   // the app's DB type
import * as schema from "../db/schema";                                  // table definitions

export async function openThrowawayDatabase(): Promise<{ db: Db; client: PGlite }> {
  const client = new PGlite();                                           // in memory
  await client.exec("CREATE ROLE anon; CREATE ROLE authenticated;");     // roles that Supabase normally provides
  const db = drizzle(client, { schema });                                // connect the query builder
  await migrate(db, { migrationsFolder: "db/migrations" });              // same tables and rules as live
  return { db: db as unknown as Db, client };                            // ready
}
