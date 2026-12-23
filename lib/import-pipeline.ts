// ── Import pipeline — shared by CSV and Sheets routes ─────
import { createHash } from "crypto";                  // SHA-256 for source_row_hash
import { type Db } from "@/db/index";                 // DB type
import * as schema from "@/db/schema";                // table definitions
import { checkRow, type ImportRow } from "@/lib/import-rows"; // the rules for one row
import { runReconciliation } from "@/lib/reconciliation"; // run after every import

// ── Pipeline result ────────────────────────────────────────
export interface ImportResult {                        // returned to the calling route handler
  inserted:     number;                               // rows newly added
  skipped:      number;                               // rows skipped due to duplicate hash
  errors:       string[];                             // per-row error messages
  flagsCreated: number;                               // new reconciliation flags written after import
}

// ── SHA-256 row hash ───────────────────────────────────────
function makeHash(...parts: string[]): string {        // pipe-joined input → 64-char hex digest
  return createHash("sha256").update(parts.join("|")).digest("hex");
}

// ── Main pipeline function ────────────────────────────────
export async function processImportRows(
  rows: ImportRow[],
  db: Db
): Promise<ImportResult> {
  const errors: string[] = [];                         // collect per-row validation errors
  let inserted = 0;
  let skipped  = 0;

  // ── Load all properties once for name→id lookup ────────
  const allProperties = await db
    .select({ id: schema.properties.id, name: schema.properties.name, baseRate: schema.properties.baseRate })
    .from(schema.properties);

  const propByName = new Map(                          // lowercase name → property row
    allProperties.map((p) => [p.name.toLowerCase(), p])
  );

  // ── Load all channels once for quick lookup ────────────
  const allChannels = await db
    .select({ id: schema.channels.id, name: schema.channels.name, propertyId: schema.channels.propertyId })
    .from(schema.channels);

  // ── Process each row ───────────────────────────────────
  for (let i = 0; i < rows.length; i++) {
    const row    = rows[i];
    const rowNum = i + 2;                              // 1-indexed with header row offset

    // Everything must make sense before anything is written
    const checked = checkRow(row, propByName);         // same rules as in the form
    if ("problem" in checked) {
      errors.push(`Row ${rowNum}: ${checked.problem}`);
      continue;
    }
    const { home: prop, nights, gross, fees } = checked; // amounts to save

    // Resolve channel — create if it doesn't exist for this property
    let channel = allChannels.find(
      (c) => c.propertyId === prop.id && c.name.toLowerCase() === row.channel.toLowerCase()
    );
    if (!channel) {
      const [newChan] = await db
        .insert(schema.channels)
        .values({ name: row.channel.toLowerCase(), propertyId: prop.id })
        .returning();
      channel = newChan;
      allChannels.push(newChan);                       // update in-memory cache to avoid duplicate inserts
    }

    // Price of one night
    const nightlyRate = gross / nights;                // price of one night

    // Build deterministic source_row_hash from identifying fields
    const hash = makeHash(row.guest_name, prop.id, row.check_in, row.check_out, channel.name);

    // Insert with conflict skip on unique source_row_hash
    try {
      const result = await db
        .insert(schema.bookings)
        .values({
          propertyId:    prop.id,
          channelId:     channel.id,
          channelName:   channel.name,
          guestName:     row.guest_name,
          checkIn:       row.check_in,
          checkOut:      row.check_out,
          gross:         gross.toFixed(2),
          fees:          fees.toFixed(2),
          nightlyRate:   nightlyRate.toFixed(2),
          status:        "confirmed",
          sourceRowHash: hash,
        })
        .onConflictDoNothing()                         // unique constraint on source_row_hash
        .returning({ id: schema.bookings.id });

      if (result.length > 0) {
        inserted++;                                    // new row successfully inserted
      } else {
        skipped++;                                     // hash already exists — row is a duplicate
      }
    } catch (err) {
      console.error(`[import] row ${rowNum}:`, err);   // full reason for the log only
      errors.push(`Row ${rowNum}: could not be saved. Please try again`);
    }
  }

  // ── Trigger reconciliation after all rows are inserted ─
  const reconcileResult = await runReconciliation(db);

  return {
    inserted,
    skipped,
    errors,
    flagsCreated: reconcileResult.flagsCreated,
  };
}
