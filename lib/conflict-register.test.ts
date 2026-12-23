// ── Tests: solving conflicts and the register ─────────────
import { beforeAll, describe, expect, it } from "vitest";                // test primitives
import { eq } from "drizzle-orm";                                        // equality operator
import type { Db } from "@/db/index";                                    // DB type
import * as schema from "@/db/schema";                                   // table definitions
import { getRegister, reopenConflict, solveConflict, type Decision } from "@/lib/conflict-register"; // code under test
import { rebuildDemoData } from "@/lib/demo/demo-data";                  // fills the database
import { openThrowawayDatabase } from "../e2e/throwaway-database";       // Postgres in memory

let db: Db;                                                              // fresh for this file
beforeAll(async () => { ({ db } = await openThrowawayDatabase()); await rebuildDemoData(db); }, 60_000);

const flagOf = async (type: string) => (await db.select().from(schema.reconciliationFlags).where(eq(schema.reconciliationFlags.type, type)))[0]; // one conflict
const statusOf = async (id: string) => (await db.select().from(schema.bookings).where(eq(schema.bookings.id, id)))[0].status; // of a booking
const decide = (flagId: string, cancel: string | null): Decision => ({ flagId, cancel, why: "One stay", checkedThrough: "Phone", suggestedBy: "rules", followed: true, aiConfidence: null });

describe("conflict register", () => {
  it("cancels, records, and can be undone", async () => {
    const flag = await flagOf("duplicate");
    const [stays, goes] = flag.bookingIds;
    const [other] = await db.insert(schema.reconciliationFlags).values({ type: "price_mismatch", bookingIds: [goes], reason: "test" }).returning(); // a second conflict of the same booking
    expect(await solveConflict(db, decide(flag.id, goes), "person")).toEqual({});
    expect([await statusOf(stays), await statusOf(goes)]).toEqual(["confirmed", "cancelled"]); // only the chosen one
    const [line] = await getRegister(db);
    expect(line).toMatchObject({ event: "solved", why: "One stay", checkedThrough: "Phone", conflict: flag.reason });
    expect(line.how).toMatch(/^Cancelled the .*\(simulation\)$/);                             // how
    expect(JSON.stringify(line)).not.toContain("person");                // the account is never shown
    const status = async (id: string) => (await db.select().from(schema.reconciliationFlags).where(eq(schema.reconciliationFlags.id, id)))[0].status;
    expect([await status(flag.id), await status(other.id)]).toEqual(["resolved", "ignored"]);
    expect((await solveConflict(db, decide(flag.id, goes), "person")).error).toContain("already solved"); // not twice

    expect(await reopenConflict(db, flag.id, "person")).toEqual({});     // undo
    expect(await statusOf(goes)).toBe("confirmed");
    expect([await status(flag.id), await status(other.id)]).toEqual(["open", "open"]);
    expect((await getRegister(db)).map((entry) => entry.event)).toEqual(["reopened", "solved"]); // both lines stay
    expect((await reopenConflict(db, flag.id, "person")).error).toContain("nothing to undo");
  });

  it("refuses bookings of other conflicts and changes nothing", async () => {
    const [flag, foreign] = [await flagOf("double_book"), await flagOf("duplicate")];
    expect((await solveConflict(db, decide(flag.id, foreign.bookingIds[0]), "person")).error).toContain("does not belong");
    expect(await statusOf(foreign.bookingIds[0])).toBe("confirmed");
  });

  it("can close a conflict without cancelling, and the demo refresh still works", async () => {
    const flag = await flagOf("double_book");
    expect(await solveConflict(db, decide(flag.id, null), "person")).toEqual({});
    await rebuildDemoData(db);                                           // removes the register first
    expect(await getRegister(db)).toEqual([]);
  }, 60_000);
});
