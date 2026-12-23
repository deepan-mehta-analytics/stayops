// ── Cleaning jobs from upcoming check-outs ────────────────
// Safe to repeat: a booking that already has a job is skipped.
import type { Db } from "@/db/index";                                    // DB type
import * as schema from "@/db/schema";                                   // table definitions
import { and, ne, gte, lte } from "drizzle-orm";                        // query helpers

export async function generateTurnovers(db: Db): Promise<{ created: number; skipped: number }> {
  const today = new Date().toISOString().split("T")[0];                 // today YYYY-MM-DD
  const in7   = (() => {                                                // 7 days from now
    const d = new Date();                                               // copy current date
    d.setDate(d.getDate() + 7);                                         // advance 7 days
    return d.toISOString().split("T")[0];                               // format YYYY-MM-DD
  })();

  const upcoming = await db                                             // bookings checking out in next 7 days
    .select()
    .from(schema.bookings)
    .where(
      and(
        ne(schema.bookings.status, "cancelled"),                        // exclude cancelled bookings
        gte(schema.bookings.checkOut, today),                           // check-out is today or later
        lte(schema.bookings.checkOut, in7),                             // check-out is within 7 days
      )
    );

  const existing = await db                                             // fetch all existing turnover tasks
    .select({ bookingId: schema.turnoverTasks.generatedFromBookingId }) // only need booking IDs
    .from(schema.turnoverTasks);
  const existingIds = new Set(existing.map((r) => r.bookingId));       // set for O(1) lookup

  const toInsert = upcoming.filter((b) => !existingIds.has(b.id));     // bookings without a task yet

  if (toInsert.length > 0) {                                            // only insert if there's something new
    await db.insert(schema.turnoverTasks).values(                       // batch insert
      toInsert.map((b) => ({
        propertyId:             b.propertyId,                          // FK → properties
        dueDate:                b.checkOut,                            // turnover due on check-out day
        status:                 "pending" as const,                    // new tasks start as pending
        generatedFromBookingId: b.id,                                  // FK → bookings (idempotency key)
      }))
    );
  }

  return { created: toInsert.length, skipped: upcoming.length - toInsert.length }; // new jobs, and those already there
}
