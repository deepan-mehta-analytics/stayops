// ── Record one real analysis for each conflict type ───────
// Costs less than $0.25: three live runs. Reads a throwaway database, never the live one.
import { writeFileSync } from "node:fs";                                 // save the recording
import { config } from "dotenv";                                         // env file loader
import { eq } from "drizzle-orm";                                        // query helper
import * as schema from "../db/schema";                                  // table definitions
import { openThrowawayDatabase } from "../e2e/throwaway-database";       // Postgres in memory
import { streamAnalysis, type StreamEvent } from "../lib/ai-agent";      // the live agent
import { rebuildDemoData } from "../lib/demo/demo-data";                 // the demo bookings

config({ path: ".env.local" });                                          // ANTHROPIC_API_KEY

async function main() {
  const { db } = await openThrowawayDatabase();                          // empty tables
  await rebuildDemoData(db);                                             // demo homes and conflicts
  const byType: Record<string, StreamEvent[]> = {};                      // the recordings
  for (const type of ["duplicate", "double_book", "price_mismatch"]) { // the types with an Ask AI button
    const [flag] = await db.select().from(schema.reconciliationFlags).where(eq(schema.reconciliationFlags.type, type)).limit(1); // one conflict
    const events: StreamEvent[] = [];                                    // this run
    let buffer = "";                                                     // unfinished line
    const reader = (await streamAnalysis(flag, db)).getReader();         // start the live run
    for (let part = await reader.read(); !part.done; part = await reader.read()) { // until it ends
      const lines = (buffer + part.value).split("\n");                   // one event on each line
      buffer = lines.pop() ?? "";                                        // keep the unfinished one
      events.push(...lines.filter(Boolean).map((line) => JSON.parse(line) as StreamEvent)); // keep the events
    }
    if (!events.some((event) => event.type === "proposal")) throw new Error(`${type}: no proposal, nothing saved`); // incomplete run
    byType[type] = events;                                               // keep it
    console.log(type, events.length, "events");                          // counts only
  }
  writeFileSync("lib/demo/recorded-analyses.json", JSON.stringify({ byType, exact: {} }, null, 2) + "\n"); // save all together
}

main().then(() => process.exit(0)).catch((error: Error) => {             // finished, or failed
  console.error("Recording failed:", error.name);                        // the name only: messages can repeat a key
  process.exit(1);                                                       // tell the caller
});
