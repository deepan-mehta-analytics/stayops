// ── Seed — a fresh local set-up ───────────────────────────
// ⚠️ Also deletes `leads` and `reports`. Never run it against the live database:
// the weekly /api/cron/refresh-demo job refreshes the live demo and keeps both.
import { config } from "dotenv";                     // env file loader
import { createDb } from "../db/index";              // lazy DB factory: connects only when called
import * as schema from "../db/schema";              // table definitions
import { rebuildDemoData } from "../lib/demo/demo-data"; // the demo bookings

config({ path: ".env.local" });                      // load DATABASE_URL before connecting

async function seed(): Promise<void> {
  const db = createDb();                              // open the connection
  await db.delete(schema.leads);                      // enquiries
  await db.delete(schema.reports);                    // weekly reports
  const counts = await rebuildDemoData(db);           // homes, bookings, conflicts, cleaning jobs
  console.log(`✅ Seed complete: ${counts.properties} properties, ${counts.bookings} bookings, ${counts.flags} flags, ${counts.turnovers} turnovers`); // summary
}

seed()                                                // run it
  .then(() => process.exit(0))                        // clean exit on success
  .catch((error) => {                                 // surface errors clearly
    console.error("❌ Seed failed:", error);          // what went wrong
    process.exit(1);                                  // non-zero exit
  });
