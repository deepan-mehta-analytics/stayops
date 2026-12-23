// ── Imports ───────────────────────────────────────────────
import { drizzle } from "drizzle-orm/postgres-js";    // Drizzle ORM adapter for postgres.js
import postgres from "postgres";                       // postgres.js low-level client
import * as schema from "./schema";                    // all table definitions for typed queries

// ── One shared connection pool ────────────────────────────
// Opened on first use, not when this file loads, so scripts can read .env.local first.
// Shared by all requests of this server: visitors must not use up the database's connections.
let shared: ReturnType<typeof open> | undefined;       // empty until someone asks

function open(url: string) {
  const onThisPc = new URL(url).hostname === "127.0.0.1"; // the throwaway test database has no SSL
  const client = postgres(url, onThisPc
    ? { ssl: false, max: 1 }                           // test: one question at a time
    : { ssl: "require", max: 5, idle_timeout: 20, prepare: false }); // live: encrypted, few connections, closed after 20 quiet seconds; the pooler can't keep prepared questions
  return drizzle(client, { schema });                  // typed queries
}

export function createDb() {
  const url = process.env.DATABASE_URL;                // read from environment at call time
  if (!url) {                                          // fail fast with a clear message
    throw new Error(
      "DATABASE_URL is not set.\n" +
      "Copy .env.local.example to .env.local and add your Supabase connection string."
    );
  }
  return (shared ??= open(url));                       // the same one every time
}

// ── Type export ───────────────────────────────────────────
// Use this type in API routes and server actions to avoid re-importing createDb.
export type Db = ReturnType<typeof createDb>;
