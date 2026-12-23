// ── Solve a conflict and write it in the register ─────────
// The cancellation is simulated: StayOps changes its own list, nothing is sent to a booking site.
import { and, arrayContains, desc, eq, inArray, ne } from "drizzle-orm"; // query helpers
import { z } from "zod";                                                 // input check
import type { Db } from "@/db/index";                                    // DB type
import * as schema from "@/db/schema";                                   // table definitions
import { asDone, planFor } from "@/lib/conflict-plan";                           // allowed choices

export const Decision = z.object({
  flagId: z.uuid(),                                                      // the conflict
  cancel: z.uuid().nullable(),                                           // booking to cancel, or none
  why: z.string().trim().min(1).max(2000),                               // always needed
  checkedThrough: z.string().trim().min(1).max(60),                      // how the guest was asked
  suggestedBy: z.enum(["ai", "rules"]),
  followed: z.boolean(),                                                 // as suggested?
  aiConfidence: z.number().int().min(0).max(100).nullable(),
});
export type Decision = z.infer<typeof Decision>;
export type RegisterEntry = Pick<Decision, "flagId" | "why" | "suggestedBy" | "followed" | "aiConfidence"> & { id: string; event: string; conflict: string; how: string; checkedThrough: string | null; createdAt: string }; // one line, as shown

const words = (text: string) => ({ error: text });                       // a refusal people can read

export async function getConflictBookings(db: Db, ids: string[]) {       // the bookings behind conflicts
  if (ids.length === 0) return [];                                       // nothing to look up
  return db
    .select({ id: schema.bookings.id, guestName: schema.bookings.guestName, propertyName: schema.properties.name, checkIn: schema.bookings.checkIn, checkOut: schema.bookings.checkOut, channelName: schema.bookings.channelName, gross: schema.bookings.gross })
    .from(schema.bookings)
    .innerJoin(schema.properties, eq(schema.bookings.propertyId, schema.properties.id))
    .where(inArray(schema.bookings.id, ids));
}

export async function getRegister(db: Db): Promise<RegisterEntry[]> {    // newest first, without the account
  const rows = await db.select().from(schema.conflictRegister).orderBy(desc(schema.conflictRegister.createdAt)).limit(100);
  return rows.map((row) => ({ id: row.id, flagId: row.flagId, event: row.event, conflict: row.conflict, how: row.how, why: row.why, checkedThrough: row.checkedThrough, suggestedBy: row.suggestedBy as "ai" | "rules", followed: row.followed, aiConfidence: row.aiConfidence, createdAt: row.createdAt.toISOString() }));
}

// All or nothing: a booking is never cancelled without a line in the register.
export async function solveConflict(db: Db, decision: Decision, personId: string): Promise<{ error?: string }> {
  return db.transaction(async (transaction) => {
    const tx = transaction as unknown as Db;                             // same query methods
    const [flag] = await tx.select().from(schema.reconciliationFlags).where(eq(schema.reconciliationFlags.id, decision.flagId)).for("update"); // two people can't solve it at once
    if (!flag) return words("This conflict does not exist any more.");
    if (flag.status !== "open") return words("This conflict is already solved.");
    const found = await getConflictBookings(tx, flag.bookingIds);        // fresh from the database
    const bookings = flag.bookingIds.flatMap((id) => found.filter((booking) => booking.id === id)); // same order as on the page
    const choice = planFor(flag.type, bookings)?.choices.find((option) => option.cancel === decision.cancel); // only a booking of this conflict
    if (!choice) return words("This choice does not belong to this conflict.");

    let paused: string[] = [];                                           // other conflicts that disappear with the booking
    if (decision.cancel) {
      await tx.update(schema.bookings).set({ status: "cancelled" }).where(eq(schema.bookings.id, decision.cancel)); // its nights are free again
      const others = await tx.update(schema.reconciliationFlags).set({ status: "ignored" })
        .where(and(ne(schema.reconciliationFlags.id, flag.id), eq(schema.reconciliationFlags.status, "open"), arrayContains(schema.reconciliationFlags.bookingIds, [decision.cancel])))
        .returning({ id: schema.reconciliationFlags.id });
      paused = others.map((other) => other.id);
    }
    const now = new Date();
    await tx.update(schema.reconciliationFlags).set({ status: "resolved", resolution: asDone(choice), resolvedAt: now, acceptedBy: personId, acceptedAt: now, aiConfidence: decision.aiConfidence }).where(eq(schema.reconciliationFlags.id, flag.id));
    await tx.insert(schema.conflictRegister).values({ flagId: flag.id, event: "solved", conflict: flag.reason ?? "", how: asDone(choice), why: decision.why, checkedThrough: decision.checkedThrough, suggestedBy: decision.suggestedBy, followed: decision.followed, aiConfidence: decision.aiConfidence, cancelledBookingId: decision.cancel, pausedFlagIds: paused, personId });
    return {};                                                           // done
  });
}

export async function reopenConflict(db: Db, flagId: string, personId: string): Promise<{ error?: string }> {
  return db.transaction(async (transaction) => {
    const tx = transaction as unknown as Db;                             // same query methods
    const [flag] = await tx.select().from(schema.reconciliationFlags).where(eq(schema.reconciliationFlags.id, flagId)).for("update");
    const [last] = await tx.select().from(schema.conflictRegister).where(eq(schema.conflictRegister.flagId, flagId)).orderBy(desc(schema.conflictRegister.createdAt)).limit(1); // what was done
    if (flag?.status !== "resolved" || last?.event !== "solved") return words("There is nothing to undo.");
    if (last.cancelledBookingId) await tx.update(schema.bookings).set({ status: "confirmed" }).where(eq(schema.bookings.id, last.cancelledBookingId)); // back in the list
    if (last.pausedFlagIds.length > 0) await tx.update(schema.reconciliationFlags).set({ status: "open" }).where(and(inArray(schema.reconciliationFlags.id, last.pausedFlagIds), eq(schema.reconciliationFlags.status, "ignored")));
    await tx.update(schema.reconciliationFlags).set({ status: "open", resolution: null, resolvedAt: null, acceptedBy: null, acceptedAt: null, aiConfidence: null }).where(eq(schema.reconciliationFlags.id, flagId));
    await tx.insert(schema.conflictRegister).values({ flagId, event: "reopened", conflict: last.conflict, how: last.cancelledBookingId ? "The booking is back in the list, and the conflict is open again" : "The conflict is open again", why: "The decision was undone", suggestedBy: last.suggestedBy, followed: false, personId });
    return {};
  });
}
